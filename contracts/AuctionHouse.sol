// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AuctionHouse
 * @notice NFT auction contract with deposit-based bidding system
 */
contract AuctionHouse is Ownable, ReentrancyGuard {
    struct Auction {
        address seller;
        address nftContract;
        uint256 tokenId;
        uint256 startingBid;
        uint256 highestBid;
        address highestBidder;
        uint256 endTime;
        bool active;
        bool nftClaimed;
    }

    struct BidDeposit {
        uint256 amount;
        bool withdrawn;
    }

    // Configuration
    uint256 public depositBasisPoints = 500; // 5% = 500 basis points
    uint256 public minimumDeposit = 0.01 ether;
    uint256 public constant PURCHASE_WINDOW = 48 hours;
    bool public paused;

    // State
    uint256 private nextAuctionId;
    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => mapping(address => BidDeposit)) public deposits;

    // Events
    event AuctionCreated(
        uint256 indexed auctionId,
        address indexed seller,
        address indexed nftContract,
        uint256 tokenId,
        uint256 startingBid,
        uint256 endTime
    );

    event BidPlaced(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 bidAmount,
        uint256 depositAmount
    );

    event AuctionEnded(
        uint256 indexed auctionId,
        address indexed winner,
        uint256 finalBid
    );

    event NFTPurchased(
        uint256 indexed auctionId,
        address indexed buyer,
        uint256 amount
    );

    event NFTReclaimed(
        uint256 indexed auctionId,
        address indexed seller
    );

    event DepositWithdrawn(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 amount
    );

    modifier notPaused() {
        require(!paused, "Contract is paused");
        _;
    }

    modifier auctionExists(uint256 auctionId) {
        require(auctionId < nextAuctionId, "Auction does not exist");
        _;
    }

    constructor() Ownable(msg.sender) {}

    /**
     * @notice Create a new NFT auction
     * @param nftContract Address of the NFT contract
     * @param tokenId Token ID to auction
     * @param startingBid Minimum starting bid in wei
     * @param durationDays Auction duration in days
     */
    function createAuction(
        address nftContract,
        uint256 tokenId,
        uint256 startingBid,
        uint256 durationDays
    ) external notPaused {
        require(nftContract != address(0), "Invalid NFT contract");
        require(startingBid > 0, "Starting bid must be > 0");
        require(durationDays > 0 && durationDays <= 30, "Duration must be 1-30 days");

        // Transfer NFT to contract
        IERC721(nftContract).transferFrom(msg.sender, address(this), tokenId);

        uint256 auctionId = nextAuctionId++;
        uint256 endTime = block.timestamp + (durationDays * 1 days);

        auctions[auctionId] = Auction({
            seller: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            startingBid: startingBid,
            highestBid: 0,
            highestBidder: address(0),
            endTime: endTime,
            active: true,
            nftClaimed: false
        });

        emit AuctionCreated(
            auctionId,
            msg.sender,
            nftContract,
            tokenId,
            startingBid,
            endTime
        );
    }

    /**
     * @notice Place a bid on an auction
     * @param auctionId The auction ID to bid on
     * @param bidAmount The total bid amount the bidder is committing to
     * @dev msg.value is the deposit (must be at least 5% of bidAmount, min 0.01 ETH)
     */
    function placeBid(uint256 auctionId, uint256 bidAmount)
        external
        payable
        notPaused
        auctionExists(auctionId)
        nonReentrant
    {
        Auction storage auction = auctions[auctionId];

        require(auction.active, "Auction not active");
        require(block.timestamp < auction.endTime, "Auction ended");
        require(msg.sender != auction.seller, "Seller cannot bid");

        require(
            bidAmount > auction.highestBid && bidAmount >= auction.startingBid,
            "Bid too low"
        );

        // Calculate required deposit (5% of bid, minimum 0.01 ETH)
        uint256 requiredDeposit = (bidAmount * depositBasisPoints) / 10000;
        if (requiredDeposit < minimumDeposit) {
            requiredDeposit = minimumDeposit;
        }

        require(msg.value >= requiredDeposit, "Insufficient deposit");

        // Store the deposit
        BidDeposit storage deposit = deposits[auctionId][msg.sender];
        deposit.amount += msg.value;

        // Update auction state
        auction.highestBid = bidAmount;
        auction.highestBidder = msg.sender;

        emit BidPlaced(auctionId, msg.sender, bidAmount, msg.value);
    }

    /**
     * @notice End an auction after the time has passed
     * @param auctionId The auction to end
     */
    function endAuction(uint256 auctionId)
        external
        auctionExists(auctionId)
    {
        Auction storage auction = auctions[auctionId];

        require(auction.active, "Auction already ended");
        require(block.timestamp >= auction.endTime, "Auction still active");

        auction.active = false;

        emit AuctionEnded(auctionId, auction.highestBidder, auction.highestBid);
    }

    /**
     * @notice Winner purchases the NFT by paying the remaining amount
     * @param auctionId The auction ID
     */
    function purchaseNFT(uint256 auctionId)
        external
        payable
        auctionExists(auctionId)
        nonReentrant
    {
        Auction storage auction = auctions[auctionId];

        require(!auction.active, "Auction still active");
        require(!auction.nftClaimed, "NFT already claimed");
        require(msg.sender == auction.highestBidder, "Not the winner");
        require(
            block.timestamp <= auction.endTime + PURCHASE_WINDOW,
            "Purchase window expired"
        );

        BidDeposit storage deposit = deposits[auctionId][msg.sender];
        uint256 depositPaid = deposit.amount;
        uint256 remainingAmount = auction.highestBid - depositPaid;

        require(msg.value >= remainingAmount, "Insufficient payment");

        // Mark as claimed
        auction.nftClaimed = true;
        deposit.withdrawn = true;

        // Transfer NFT to winner
        IERC721(auction.nftContract).transferFrom(
            address(this),
            msg.sender,
            auction.tokenId
        );

        // Transfer total payment to seller
        uint256 totalPayment = depositPaid + msg.value;
        (bool success, ) = auction.seller.call{value: totalPayment}("");
        require(success, "Payment to seller failed");

        // Refund excess payment
        if (msg.value > remainingAmount) {
            uint256 refund = msg.value - remainingAmount;
            (bool refundSuccess, ) = msg.sender.call{value: refund}("");
            require(refundSuccess, "Refund failed");
        }

        emit NFTPurchased(auctionId, msg.sender, totalPayment);
    }

    /**
     * @notice Seller reclaims NFT if winner doesn't purchase within 48 hours
     * @param auctionId The auction ID
     */
    function reclaimNFT(uint256 auctionId)
        external
        auctionExists(auctionId)
        nonReentrant
    {
        Auction storage auction = auctions[auctionId];

        require(!auction.active, "Auction still active");
        require(!auction.nftClaimed, "NFT already claimed");
        require(msg.sender == auction.seller, "Not the seller");
        require(
            block.timestamp > auction.endTime + PURCHASE_WINDOW,
            "Purchase window not expired"
        );

        auction.nftClaimed = true;

        // Return NFT to seller
        IERC721(auction.nftContract).transferFrom(
            address(this),
            auction.seller,
            auction.tokenId
        );

        // Winner forfeits deposit (keep it or send to seller)
        if (auction.highestBidder != address(0)) {
            BidDeposit storage winnerDeposit = deposits[auctionId][auction.highestBidder];
            if (winnerDeposit.amount > 0 && !winnerDeposit.withdrawn) {
                winnerDeposit.withdrawn = true;
                // Transfer forfeited deposit to seller as penalty
                (bool success, ) = auction.seller.call{value: winnerDeposit.amount}("");
                require(success, "Penalty transfer failed");
            }
        }

        emit NFTReclaimed(auctionId, auction.seller);
    }

    /**
     * @notice Losing bidders withdraw their deposits after auction ends
     * @param auctionId The auction ID
     */
    function withdrawDeposit(uint256 auctionId)
        external
        auctionExists(auctionId)
        nonReentrant
    {
        Auction storage auction = auctions[auctionId];

        require(!auction.active, "Auction still active");
        require(msg.sender != auction.highestBidder, "Winner cannot withdraw");

        BidDeposit storage deposit = deposits[auctionId][msg.sender];

        require(deposit.amount > 0, "No deposit to withdraw");
        require(!deposit.withdrawn, "Deposit already withdrawn");

        uint256 amount = deposit.amount;
        deposit.withdrawn = true;

        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Withdrawal failed");

        emit DepositWithdrawn(auctionId, msg.sender, amount);
    }

    /**
     * @notice Get auction details
     */
    function getAuction(uint256 auctionId)
        external
        view
        auctionExists(auctionId)
        returns (Auction memory)
    {
        return auctions[auctionId];
    }

    /**
     * @notice Get deposit info for a bidder
     */
    function getDeposit(uint256 auctionId, address bidder)
        external
        view
        auctionExists(auctionId)
        returns (BidDeposit memory)
    {
        return deposits[auctionId][bidder];
    }

    /**
     * @notice Get total number of auctions created
     */
    function getTotalAuctions() external view returns (uint256) {
        return nextAuctionId;
    }

    // Admin functions

    /**
     * @notice Update deposit percentage
     * @param newBasisPoints New basis points (500 = 5%)
     */
    function setDepositBasisPoints(uint256 newBasisPoints) external onlyOwner {
        require(newBasisPoints <= 1000, "Max 10%");
        depositBasisPoints = newBasisPoints;
    }

    /**
     * @notice Update minimum deposit
     * @param newMinimum New minimum deposit in wei
     */
    function setMinimumDeposit(uint256 newMinimum) external onlyOwner {
        require(newMinimum > 0, "Must be > 0");
        minimumDeposit = newMinimum;
    }

    /**
     * @notice Pause/unpause contract
     */
    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
    }

    /**
     * @notice Emergency withdrawal (owner only)
     */
    function emergencyWithdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No balance");
        (bool success, ) = owner().call{value: balance}("");
        require(success, "Withdrawal failed");
    }
}
