export interface Auction {
  seller: `0x${string}`;
  nftContract: `0x${string}`;
  tokenId: bigint;
  startingBid: bigint;
  highestBid: bigint;
  highestBidder: `0x${string}`;
  endTime: bigint;
  active: boolean;
  nftClaimed: boolean;
}

export interface BidDeposit {
  amount: bigint;
  withdrawn: boolean;
}

export interface NFTMetadata {
  name: string;
  description: string;
  image: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
}

export enum AuctionStatus {
  ACTIVE = "active",
  ENDED = "ended",
  CLAIMED = "claimed",
}
