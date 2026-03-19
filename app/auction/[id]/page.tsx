"use client";

import { useState } from "react";
import { use } from "react";
import Image from "next/image";
import { useAccount } from "wagmi";
import {
  useGetAuction,
  useGetDeposit,
  usePlaceBid,
  usePurchaseNFT,
  useEndAuction,
  useWithdrawDeposit,
  useReclaimNFT,
} from "@/lib/hooks/useAuctionContract";
import { CountdownTimer } from "@/components/countdown-timer";
import { formatAPE, shortenAddress, parseAPE, calculateRequiredDeposit } from "@/lib/utils";
import { Auction, BidDeposit } from "@/lib/types";

export default function AuctionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const auctionId = BigInt(resolvedParams.id);
  const { address } = useAccount();

  const [bidAmount, setBidAmount] = useState("");

  const { data: auctionData, refetch: refetchAuction } = useGetAuction(auctionId);
  const { data: depositData, refetch: refetchDeposit } = useGetDeposit(auctionId, address);

  const { placeBid, isPending: isPlacingBid, isSuccess: bidSuccess } = usePlaceBid();
  const { purchaseNFT, isPending: isPurchasing, isSuccess: purchaseSuccess } = usePurchaseNFT();
  const { endAuction, isPending: isEnding } = useEndAuction();
  const { withdrawDeposit, isPending: isWithdrawing } = useWithdrawDeposit();
  const { reclaimNFT, isPending: isReclaiming } = useReclaimNFT();

  // Extract auction from tuple/array if needed
  const auction: Auction | null = auctionData ? (Array.isArray(auctionData) ? {
    seller: auctionData[0] as `0x${string}`,
    nftContract: auctionData[1] as `0x${string}`,
    tokenId: auctionData[2] as bigint,
    startingBid: auctionData[3] as bigint,
    highestBid: auctionData[4] as bigint,
    highestBidder: auctionData[5] as `0x${string}`,
    endTime: auctionData[6] as bigint,
    active: auctionData[7] as boolean,
    nftClaimed: auctionData[8] as boolean,
  } : auctionData as Auction) : null;

  const userDeposit: BidDeposit | null = depositData ? (Array.isArray(depositData) ? {
    amount: depositData[0] as bigint,
    withdrawn: depositData[1] as boolean,
  } : depositData as BidDeposit) : null;

  if (!auction) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8 animate-pulse">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="aspect-square bg-gray-200 rounded-lg"></div>
            <div className="space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const now = BigInt(Math.floor(Date.now() / 1000));
  const isActive = auction.active && now < auction.endTime;
  const isEnded = !auction.active || now >= auction.endTime;
  const isWinner = address && auction.highestBidder.toLowerCase() === address.toLowerCase();
  const isSeller = address && auction.seller.toLowerCase() === address.toLowerCase();

  const handlePlaceBid = () => {
    const bid = parseAPE(bidAmount);
    if (bid <= 0n) return alert("Please enter a valid bid amount");
    if (auction.highestBid > 0n && bid <= auction.highestBid) {
      return alert("Bid must be higher than current highest bid");
    }
    if (bid < auction.startingBid) {
      return alert("Bid must be at least the starting bid");
    }

    const deposit = calculateRequiredDeposit(bid);
    placeBid(auctionId, bid, deposit);
  };

  const handlePurchase = () => {
    if (!userDeposit) return;
    const remainingAmount = auction.highestBid - userDeposit.amount;
    purchaseNFT(auctionId, remainingAmount);
  };

  if (bidSuccess || purchaseSuccess) {
    setTimeout(() => {
      refetchAuction();
      refetchDeposit();
    }, 2000);
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="grid md:grid-cols-2 gap-8 p-8">
          {/* NFT Image */}
          <div className="relative aspect-square bg-gray-200 rounded-lg overflow-hidden">
            <Image src="/placeholder-nft.png" alt="NFT" fill className="object-cover" />
          </div>

          {/* Auction Details */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">NFT #{auctionId.toString()}</h1>
              <p className="text-gray-600">Token ID: {auction.tokenId.toString()}</p>
              <p className="text-sm text-gray-500">
                Contract: {shortenAddress(auction.nftContract)}
              </p>
            </div>

            {/* Current Bid Info */}
            <div className="bg-gray-50 p-6 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Current Highest Bid</p>
              <p className="text-3xl font-bold">
                {auction.highestBid > 0n ? `${formatAPE(auction.highestBid)} APE` : "No bids yet"}
              </p>
              {auction.highestBidder !== "0x0000000000000000000000000000000000000000" && (
                <p className="text-sm text-gray-600 mt-2">
                  by {shortenAddress(auction.highestBidder)}
                  {isWinner && <span className="text-green-600 font-semibold"> (You!)</span>}
                </p>
              )}
            </div>

            {/* Countdown / Status */}
            <div>
              {isActive ? (
                <CountdownTimer endTime={auction.endTime} />
              ) : (
                <p className="text-red-500 font-semibold text-lg">Auction Ended</p>
              )}
            </div>

            {/* Bidding Form */}
            {isActive && !isSeller && address && (
              <div className="border-t pt-6 space-y-4">
                <h3 className="font-semibold text-lg">Place Your Bid</h3>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Bid Amount (APE)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    placeholder={
                      auction.highestBid > 0n
                        ? `Minimum: ${formatAPE(auction.highestBid + parseAPE("0.01"))}`
                        : `Starting bid: ${formatAPE(auction.startingBid)}`
                    }
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isPlacingBid}
                  />
                  {bidAmount && (
                    <p className="text-sm text-gray-600 mt-1">
                      Required deposit: ~{formatAPE(calculateRequiredDeposit(parseAPE(bidAmount)))}{" "}
                      APE
                    </p>
                  )}
                </div>
                <button
                  onClick={handlePlaceBid}
                  disabled={isPlacingBid || !bidAmount}
                  className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
                >
                  {isPlacingBid ? "Placing Bid..." : "Place Bid"}
                </button>
              </div>
            )}

            {/* Winner Actions */}
            {isEnded && isWinner && !auction.nftClaimed && (
              <div className="border-t pt-6 space-y-4">
                <h3 className="font-semibold text-lg text-green-600">You Won!</h3>
                <p className="text-sm text-gray-600">
                  You have 48 hours to complete the purchase.
                </p>
                <div className="bg-gray-50 p-4 rounded-lg text-sm">
                  <div className="flex justify-between mb-2">
                    <span>Winning bid:</span>
                    <span className="font-semibold">{formatAPE(auction.highestBid)} APE</span>
                  </div>
                  <div className="flex justify-between mb-2">
                    <span>Deposit paid:</span>
                    <span className="font-semibold">
                      {userDeposit ? formatAPE(userDeposit.amount) : "0"} APE
                    </span>
                  </div>
                  <div className="flex justify-between border-t pt-2">
                    <span className="font-semibold">Remaining:</span>
                    <span className="font-bold text-lg">
                      {userDeposit ? formatAPE(auction.highestBid - userDeposit.amount) : "0"} APE
                    </span>
                  </div>
                </div>
                <button
                  onClick={handlePurchase}
                  disabled={isPurchasing}
                  className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
                >
                  {isPurchasing ? "Purchasing..." : "Complete Purchase"}
                </button>
              </div>
            )}

            {/* Seller Actions */}
            {isSeller && isEnded && !auction.nftClaimed && (
              <div className="border-t pt-6 space-y-4">
                <button
                  onClick={() => reclaimNFT(auctionId)}
                  disabled={isReclaiming}
                  className="w-full bg-gray-500 hover:bg-gray-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
                >
                  {isReclaiming ? "Reclaiming..." : "Reclaim NFT (After 48h)"}
                </button>
              </div>
            )}

            {/* Losing Bidder Actions */}
            {isEnded && !isWinner && !isSeller && userDeposit && userDeposit.amount > 0n && !userDeposit.withdrawn && (
              <div className="border-t pt-6 space-y-4">
                <p className="text-sm text-gray-600">You can withdraw your deposit.</p>
                <button
                  onClick={() => withdrawDeposit(auctionId)}
                  disabled={isWithdrawing}
                  className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
                >
                  {isWithdrawing ? "Withdrawing..." : `Withdraw ${formatAPE(userDeposit.amount)} APE`}
                </button>
              </div>
            )}

            {/* End Auction Button */}
            {!auction.active && now >= auction.endTime && (
              <div className="border-t pt-6">
                <button
                  onClick={() => endAuction(auctionId)}
                  disabled={isEnding}
                  className="w-full bg-gray-500 hover:bg-gray-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg transition"
                >
                  {isEnding ? "Ending..." : "End Auction"}
                </button>
              </div>
            )}

            {/* Seller Info */}
            <div className="border-t pt-6 text-sm text-gray-600">
              <p>
                Seller: <span className="font-mono">{shortenAddress(auction.seller)}</span>
              </p>
              <p>
                Starting Bid: <span className="font-semibold">{formatAPE(auction.startingBid)} APE</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
