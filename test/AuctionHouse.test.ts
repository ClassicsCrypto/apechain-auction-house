import { expect } from "chai";
import hre from "hardhat";
const ethers = hre.ethers;
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { AuctionHouse, MockNFT } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("AuctionHouse", function () {
  let auctionHouse: AuctionHouse;
  let mockNFT: MockNFT;
  let owner: HardhatEthersSigner;
  let seller: HardhatEthersSigner;
  let bidder1: HardhatEthersSigner;
  let bidder2: HardhatEthersSigner;
  let bidder3: HardhatEthersSigner;

  const STARTING_BID = ethers.parseEther("1");
  const DURATION_DAYS = 7;

  beforeEach(async function () {
    [owner, seller, bidder1, bidder2, bidder3] = await ethers.getSigners();

    // Deploy MockNFT
    const MockNFTFactory = await ethers.getContractFactory("MockNFT");
    mockNFT = await MockNFTFactory.deploy();
    await mockNFT.waitForDeployment();

    // Deploy AuctionHouse
    const AuctionHouseFactory = await ethers.getContractFactory("AuctionHouse");
    auctionHouse = await AuctionHouseFactory.deploy();
    await auctionHouse.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await auctionHouse.owner()).to.equal(owner.address);
    });

    it("Should set correct default values", async function () {
      expect(await auctionHouse.depositBasisPoints()).to.equal(500);
      expect(await auctionHouse.minimumDeposit()).to.equal(ethers.parseEther("0.01"));
      expect(await auctionHouse.paused()).to.equal(false);
    });
  });

  describe("Create Auction", function () {
    let tokenId: bigint;

    beforeEach(async function () {
      // Mint NFT to seller
      const tx = await mockNFT.connect(seller).mint(seller.address);
      const receipt = await tx.wait();
      tokenId = 0n; // First token ID
    });

    it("Should create auction successfully", async function () {
      // Approve NFT transfer
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), tokenId);

      const tx = await auctionHouse
        .connect(seller)
        .createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, DURATION_DAYS);

      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt!.blockNumber);
      const expectedEndTime = block!.timestamp + DURATION_DAYS * 24 * 60 * 60;

      await expect(tx)
        .to.emit(auctionHouse, "AuctionCreated")
        .withArgs(
          0,
          seller.address,
          await mockNFT.getAddress(),
          tokenId,
          STARTING_BID,
          expectedEndTime
        );

      // Verify NFT transferred to contract
      expect(await mockNFT.ownerOf(tokenId)).to.equal(await auctionHouse.getAddress());

      // Verify auction state
      const auction = await auctionHouse.getAuction(0);
      expect(auction.seller).to.equal(seller.address);
      expect(auction.startingBid).to.equal(STARTING_BID);
      expect(auction.active).to.equal(true);
    });

    it("Should reject invalid parameters", async function () {
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), tokenId);

      // Zero starting bid
      await expect(
        auctionHouse.connect(seller).createAuction(await mockNFT.getAddress(), tokenId, 0, DURATION_DAYS)
      ).to.be.revertedWith("Starting bid must be > 0");

      // Zero duration
      await expect(
        auctionHouse.connect(seller).createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, 0)
      ).to.be.revertedWith("Duration must be 1-30 days");

      // Duration too long
      await expect(
        auctionHouse.connect(seller).createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, 31)
      ).to.be.revertedWith("Duration must be 1-30 days");
    });

    it("Should fail if NFT not approved", async function () {
      await expect(
        auctionHouse.connect(seller).createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, DURATION_DAYS)
      ).to.be.reverted;
    });
  });

  describe("Bidding", function () {
    let tokenId: bigint;
    let auctionId: bigint;

    beforeEach(async function () {
      // Setup: Create an auction
      tokenId = 0n;
      await mockNFT.connect(seller).mint(seller.address);
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), tokenId);
      await auctionHouse
        .connect(seller)
        .createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, DURATION_DAYS);
      auctionId = 0n;
    });

    it("Should place bid with correct deposit", async function () {
      const bidAmount = ethers.parseEther("2");
      const requiredDeposit = (bidAmount * 500n) / 10000n; // 5%

      const tx = await auctionHouse.connect(bidder1).placeBid(auctionId, bidAmount, { value: requiredDeposit });

      await expect(tx)
        .to.emit(auctionHouse, "BidPlaced")
        .withArgs(auctionId, bidder1.address, bidAmount, requiredDeposit);

      const auction = await auctionHouse.getAuction(auctionId);
      expect(auction.highestBid).to.equal(bidAmount);
      expect(auction.highestBidder).to.equal(bidder1.address);
    });

    it("Should accept higher bids", async function () {
      const bid1 = ethers.parseEther("1.5");
      const bid2 = ethers.parseEther("2");
      const deposit1 = (bid1 * 500n) / 10000n;
      const deposit2 = (bid2 * 500n) / 10000n;

      await auctionHouse.connect(bidder1).placeBid(auctionId, bid1, { value: deposit1 });
      await auctionHouse.connect(bidder2).placeBid(auctionId, bid2, { value: deposit2 });

      const auction = await auctionHouse.getAuction(auctionId);
      expect(auction.highestBid).to.equal(bid2);
      expect(auction.highestBidder).to.equal(bidder2.address);
    });

    it("Should reject bid below starting bid", async function () {
      const lowBid = ethers.parseEther("0.5");
      const deposit = ethers.parseEther("0.01");
      await expect(
        auctionHouse.connect(bidder1).placeBid(auctionId, lowBid, { value: deposit })
      ).to.be.revertedWith("Bid too low");
    });

    it("Should reject bid lower than current highest", async function () {
      const bid1 = ethers.parseEther("2");
      const bid2 = ethers.parseEther("1.5");
      await auctionHouse.connect(bidder1).placeBid(auctionId, bid1, { value: (bid1 * 500n) / 10000n });
      await expect(
        auctionHouse.connect(bidder2).placeBid(auctionId, bid2, { value: (bid2 * 500n) / 10000n })
      ).to.be.revertedWith("Bid too low");
    });

    it("Should reject seller bidding on own auction", async function () {
      const bid = ethers.parseEther("2");
      await expect(
        auctionHouse.connect(seller).placeBid(auctionId, bid, { value: (bid * 500n) / 10000n })
      ).to.be.revertedWith("Seller cannot bid");
    });

    it("Should reject bids after auction ends", async function () {
      // Fast forward past auction end
      await time.increase(DURATION_DAYS * 24 * 60 * 60 + 1);

      const bid = ethers.parseEther("2");
      await expect(
        auctionHouse.connect(bidder1).placeBid(auctionId, bid, { value: (bid * 500n) / 10000n })
      ).to.be.revertedWith("Auction ended");
    });

    it("Should enforce minimum deposit", async function () {
      const bidAmount = ethers.parseEther("5");
      const tinyDeposit = ethers.parseEther("0.001");
      await expect(
        auctionHouse.connect(bidder1).placeBid(auctionId, bidAmount, { value: tinyDeposit })
      ).to.be.revertedWith("Insufficient deposit");
    });
  });

  describe("End Auction", function () {
    let tokenId: bigint;
    let auctionId: bigint;

    beforeEach(async function () {
      tokenId = 0n;
      await mockNFT.connect(seller).mint(seller.address);
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), tokenId);
      await auctionHouse
        .connect(seller)
        .createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, DURATION_DAYS);
      auctionId = 0n;
    });

    it("Should end auction after duration", async function () {
      const bidAmount = ethers.parseEther("2");
      const deposit = (bidAmount * 500n) / 10000n;
      await auctionHouse.connect(bidder1).placeBid(auctionId, bidAmount, { value: deposit });

      // Fast forward
      await time.increase(DURATION_DAYS * 24 * 60 * 60 + 1);

      const tx = await auctionHouse.endAuction(auctionId);
      await expect(tx)
        .to.emit(auctionHouse, "AuctionEnded")
        .withArgs(auctionId, bidder1.address, bidAmount);

      const auction = await auctionHouse.getAuction(auctionId);
      expect(auction.active).to.equal(false);
    });

    it("Should reject ending auction before duration", async function () {
      await expect(auctionHouse.endAuction(auctionId)).to.be.revertedWith("Auction still active");
    });

    it("Should reject ending already ended auction", async function () {
      await time.increase(DURATION_DAYS * 24 * 60 * 60 + 1);
      await auctionHouse.endAuction(auctionId);

      await expect(auctionHouse.endAuction(auctionId)).to.be.revertedWith("Auction already ended");
    });
  });

  describe("Purchase NFT", function () {
    let tokenId: bigint;
    let auctionId: bigint;

    beforeEach(async function () {
      tokenId = 0n;
      await mockNFT.connect(seller).mint(seller.address);
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), tokenId);
      await auctionHouse
        .connect(seller)
        .createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, DURATION_DAYS);
      auctionId = 0n;

      // Place bid and end auction
      const bidAmount = ethers.parseEther("2");
      const deposit = (bidAmount * 500n) / 10000n;
      await auctionHouse.connect(bidder1).placeBid(auctionId, bidAmount, { value: deposit });
      await time.increase(DURATION_DAYS * 24 * 60 * 60 + 1);
      await auctionHouse.endAuction(auctionId);
    });

    it("Should allow winner to purchase NFT", async function () {
      const auction = await auctionHouse.getAuction(auctionId);
      const deposit = await auctionHouse.getDeposit(auctionId, bidder1.address);
      const remainingAmount = auction.highestBid - deposit.amount;

      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);

      const tx = await auctionHouse.connect(bidder1).purchaseNFT(auctionId, { value: remainingAmount });

      await expect(tx)
        .to.emit(auctionHouse, "NFTPurchased")
        .withArgs(auctionId, bidder1.address, auction.highestBid);

      // Verify NFT transferred to winner
      expect(await mockNFT.ownerOf(tokenId)).to.equal(bidder1.address);

      // Verify seller received payment
      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);
      expect(sellerBalanceAfter - sellerBalanceBefore).to.equal(auction.highestBid);
    });

    it("Should reject non-winner purchase attempt", async function () {
      await expect(
        auctionHouse.connect(bidder2).purchaseNFT(auctionId, { value: ethers.parseEther("2") })
      ).to.be.revertedWith("Not the winner");
    });

    it("Should reject purchase after window expires", async function () {
      // Fast forward past 48 hour window
      await time.increase(48 * 60 * 60 + 1);

      await expect(
        auctionHouse.connect(bidder1).purchaseNFT(auctionId, { value: ethers.parseEther("2") })
      ).to.be.revertedWith("Purchase window expired");
    });

    it("Should reject insufficient payment", async function () {
      const auction = await auctionHouse.getAuction(auctionId);
      const deposit = await auctionHouse.getDeposit(auctionId, bidder1.address);
      const requiredAmount = auction.highestBid - deposit.amount;
      const insufficientAmount = requiredAmount > ethers.parseEther("0.1")
        ? requiredAmount - ethers.parseEther("0.1")
        : 0n;

      await expect(
        auctionHouse.connect(bidder1).purchaseNFT(auctionId, { value: insufficientAmount })
      ).to.be.revertedWith("Insufficient payment");
    });
  });

  describe("Reclaim NFT", function () {
    let tokenId: bigint;
    let auctionId: bigint;

    beforeEach(async function () {
      tokenId = 0n;
      await mockNFT.connect(seller).mint(seller.address);
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), tokenId);
      await auctionHouse
        .connect(seller)
        .createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, DURATION_DAYS);
      auctionId = 0n;

      // Place bid and end auction
      const bidAmount = ethers.parseEther("2");
      const deposit = (bidAmount * 500n) / 10000n;
      await auctionHouse.connect(bidder1).placeBid(auctionId, bidAmount, { value: deposit });
      await time.increase(DURATION_DAYS * 24 * 60 * 60 + 1);
      await auctionHouse.endAuction(auctionId);
    });

    it("Should allow seller to reclaim NFT after purchase window", async function () {
      // Fast forward past 48 hour window
      await time.increase(48 * 60 * 60 + 1);

      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);

      const tx = await auctionHouse.connect(seller).reclaimNFT(auctionId);
      await expect(tx).to.emit(auctionHouse, "NFTReclaimed").withArgs(auctionId, seller.address);

      // Verify NFT returned to seller
      expect(await mockNFT.ownerOf(tokenId)).to.equal(seller.address);

      // Verify seller received forfeited deposit
      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);
      const deposit = await auctionHouse.getDeposit(auctionId, bidder1.address);
      expect(sellerBalanceAfter).to.be.gt(sellerBalanceBefore);
    });

    it("Should reject reclaim before window expires", async function () {
      await expect(auctionHouse.connect(seller).reclaimNFT(auctionId)).to.be.revertedWith(
        "Purchase window not expired"
      );
    });

    it("Should reject reclaim by non-seller", async function () {
      await time.increase(48 * 60 * 60 + 1);
      await expect(auctionHouse.connect(bidder2).reclaimNFT(auctionId)).to.be.revertedWith("Not the seller");
    });
  });

  describe("Withdraw Deposit", function () {
    let tokenId: bigint;
    let auctionId: bigint;

    beforeEach(async function () {
      tokenId = 0n;
      await mockNFT.connect(seller).mint(seller.address);
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), tokenId);
      await auctionHouse
        .connect(seller)
        .createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, DURATION_DAYS);
      auctionId = 0n;

      // Multiple bids
      const bid1 = ethers.parseEther("1.5");
      const bid2 = ethers.parseEther("2");
      const bid3 = ethers.parseEther("2.5");
      await auctionHouse.connect(bidder1).placeBid(auctionId, bid1, { value: (bid1 * 500n) / 10000n });
      await auctionHouse.connect(bidder2).placeBid(auctionId, bid2, { value: (bid2 * 500n) / 10000n });
      await auctionHouse.connect(bidder3).placeBid(auctionId, bid3, { value: (bid3 * 500n) / 10000n });

      // End auction
      await time.increase(DURATION_DAYS * 24 * 60 * 60 + 1);
      await auctionHouse.endAuction(auctionId);
    });

    it("Should allow losing bidders to withdraw deposits", async function () {
      const deposit1 = await auctionHouse.getDeposit(auctionId, bidder1.address);
      const balanceBefore = await ethers.provider.getBalance(bidder1.address);

      const tx = await auctionHouse.connect(bidder1).withdrawDeposit(auctionId);
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;

      await expect(tx)
        .to.emit(auctionHouse, "DepositWithdrawn")
        .withArgs(auctionId, bidder1.address, deposit1.amount);

      const balanceAfter = await ethers.provider.getBalance(bidder1.address);
      expect(balanceAfter).to.equal(balanceBefore + deposit1.amount - gasUsed);
    });

    it("Should reject winner withdrawing deposit", async function () {
      await expect(auctionHouse.connect(bidder3).withdrawDeposit(auctionId)).to.be.revertedWith(
        "Winner cannot withdraw"
      );
    });

    it("Should reject withdrawal before auction ends", async function () {
      // Create new auction
      const newTokenId = 1n;
      await mockNFT.connect(seller).mint(seller.address);
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), newTokenId);
      await auctionHouse
        .connect(seller)
        .createAuction(await mockNFT.getAddress(), newTokenId, STARTING_BID, DURATION_DAYS);
      const newAuctionId = 1n;

      const bid = ethers.parseEther("2");
      await auctionHouse.connect(bidder1).placeBid(newAuctionId, bid, { value: (bid * 500n) / 10000n });

      await expect(auctionHouse.connect(bidder1).withdrawDeposit(newAuctionId)).to.be.revertedWith(
        "Auction still active"
      );
    });

    it("Should reject double withdrawal", async function () {
      await auctionHouse.connect(bidder1).withdrawDeposit(auctionId);
      await expect(auctionHouse.connect(bidder1).withdrawDeposit(auctionId)).to.be.revertedWith(
        "Deposit already withdrawn"
      );
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to update deposit basis points", async function () {
      await auctionHouse.setDepositBasisPoints(1000);
      expect(await auctionHouse.depositBasisPoints()).to.equal(1000);
    });

    it("Should reject basis points over 10%", async function () {
      await expect(auctionHouse.setDepositBasisPoints(1001)).to.be.revertedWith("Max 10%");
    });

    it("Should allow owner to update minimum deposit", async function () {
      const newMinimum = ethers.parseEther("0.05");
      await auctionHouse.setMinimumDeposit(newMinimum);
      expect(await auctionHouse.minimumDeposit()).to.equal(newMinimum);
    });

    it("Should allow owner to pause contract", async function () {
      await auctionHouse.setPaused(true);
      expect(await auctionHouse.paused()).to.equal(true);

      // Try creating auction when paused
      const tokenId = 0n;
      await mockNFT.connect(seller).mint(seller.address);
      await mockNFT.connect(seller).approve(await auctionHouse.getAddress(), tokenId);

      await expect(
        auctionHouse.connect(seller).createAuction(await mockNFT.getAddress(), tokenId, STARTING_BID, DURATION_DAYS)
      ).to.be.revertedWith("Contract is paused");
    });

    it("Should reject non-owner admin calls", async function () {
      await expect(auctionHouse.connect(bidder1).setDepositBasisPoints(1000)).to.be.reverted;
      await expect(auctionHouse.connect(bidder1).setPaused(true)).to.be.reverted;
    });
  });
});
