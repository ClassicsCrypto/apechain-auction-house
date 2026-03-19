"use client";

import Link from "next/link";
import Image from "next/image";
import { Auction } from "@/lib/types";
import { formatAPE, shortenAddress } from "@/lib/utils";
import { CountdownTimer } from "./countdown-timer";

interface AuctionCardProps {
  auctionId: bigint;
  auction: Auction;
}

export function AuctionCard({ auctionId, auction }: AuctionCardProps) {
  const isActive = auction.active && BigInt(Math.floor(Date.now() / 1000)) < auction.endTime;

  return (
    <Link href={`/auction/${auctionId}`}>
      <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition cursor-pointer">
        <div className="relative aspect-square bg-gray-200">
          <Image
            src="/placeholder-nft.png"
            alt="NFT"
            fill
            className="object-cover"
            onError={(e) => {
              e.currentTarget.src = "/placeholder-nft.png";
            }}
          />
          {!isActive && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
              <span className="text-white font-bold text-lg">ENDED</span>
            </div>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div>
            <h3 className="font-bold text-lg truncate">NFT #{auctionId.toString()}</h3>
            <p className="text-sm text-gray-500">
              Collection: {shortenAddress(auction.nftContract)}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Current Bid</p>
              <p className="font-bold text-lg">
                {auction.highestBid > 0n ? `${formatAPE(auction.highestBid)} APE` : "No bids"}
              </p>
            </div>
            {auction.highestBidder !== "0x0000000000000000000000000000000000000000" && (
              <div className="text-right">
                <p className="text-xs text-gray-500">Bidder</p>
                <p className="text-sm font-mono">{shortenAddress(auction.highestBidder)}</p>
              </div>
            )}
          </div>

          {isActive ? (
            <CountdownTimer endTime={auction.endTime} />
          ) : (
            <div className="text-sm text-red-500 font-semibold">Auction Ended</div>
          )}
        </div>
      </div>
    </Link>
  );
}
