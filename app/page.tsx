"use client";

import { useState, useMemo } from "react";
import { useGetTotalAuctions, useGetAuction } from "@/lib/hooks/useAuctionContract";
import { AuctionCard } from "@/components/auction-card";
import { AuctionStatus, Auction } from "@/lib/types";

export default function HomePage() {
  const [filter, setFilter] = useState<AuctionStatus | "all">("all");
  const { data: totalAuctions } = useGetTotalAuctions();

  // Generate array of auction IDs to fetch
  const auctionIds = useMemo(() => {
    if (!totalAuctions) return [];
    const count = Number(totalAuctions);
    return Array.from({ length: count }, (_, i) => BigInt(i));
  }, [totalAuctions]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-gray-900 mb-2">NFT Auctions</h1>
        <p className="text-gray-600">Browse and bid on exclusive NFTs on ApeChain</p>
      </div>

      {/* Filter Buttons */}
      <div className="flex gap-4">
        <button
          onClick={() => setFilter("all")}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            filter === "all"
              ? "bg-blue-500 text-white"
              : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
          }`}
        >
          All Auctions
        </button>
        <button
          onClick={() => setFilter(AuctionStatus.ACTIVE)}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            filter === AuctionStatus.ACTIVE
              ? "bg-green-500 text-white"
              : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setFilter(AuctionStatus.ENDED)}
          className={`px-4 py-2 rounded-lg font-medium transition ${
            filter === AuctionStatus.ENDED
              ? "bg-red-500 text-white"
              : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
          }`}
        >
          Ended
        </button>
      </div>

      {/* Auctions Grid */}
      {!totalAuctions || Number(totalAuctions) === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-500 text-lg">No auctions yet. Be the first to create one!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {auctionIds.map((auctionId) => (
            <AuctionItem key={auctionId.toString()} auctionId={auctionId} filter={filter} />
          ))}
        </div>
      )}
    </div>
  );
}

function AuctionItem({ auctionId, filter }: { auctionId: bigint; filter: string }) {
  const { data: auctionData } = useGetAuction(auctionId);

  // Extract auction from tuple/array if needed
  const auction: Auction | null = auctionData
    ? Array.isArray(auctionData)
      ? {
          seller: auctionData[0] as `0x${string}`,
          nftContract: auctionData[1] as `0x${string}`,
          tokenId: auctionData[2] as bigint,
          startingBid: auctionData[3] as bigint,
          highestBid: auctionData[4] as bigint,
          highestBidder: auctionData[5] as `0x${string}`,
          endTime: auctionData[6] as bigint,
          active: auctionData[7] as boolean,
          nftClaimed: auctionData[8] as boolean,
        }
      : (auctionData as Auction)
    : null;

  if (!auction) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
        <div className="aspect-square bg-gray-200 rounded mb-4"></div>
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
      </div>
    );
  }

  const now = BigInt(Math.floor(Date.now() / 1000));
  const isActive = auction.active && now < auction.endTime;
  const isEnded = !auction.active || now >= auction.endTime;

  // Apply filter
  if (filter === AuctionStatus.ACTIVE && !isActive) return null;
  if (filter === AuctionStatus.ENDED && !isEnded) return null;

  return <AuctionCard auctionId={auctionId} auction={auction} />;
}
