import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import AuctionHouseABI from "../contracts/AuctionHouse.json";

const AUCTION_HOUSE_ADDRESS = process.env.NEXT_PUBLIC_AUCTION_HOUSE_ADDRESS as `0x${string}`;

export function useGetAuction(auctionId: bigint | undefined) {
  return useReadContract({
    address: AUCTION_HOUSE_ADDRESS,
    abi: AuctionHouseABI.abi,
    functionName: "getAuction",
    args: auctionId !== undefined ? [auctionId] : undefined,
    query: {
      enabled: auctionId !== undefined,
    },
  });
}

export function useGetTotalAuctions() {
  return useReadContract({
    address: AUCTION_HOUSE_ADDRESS,
    abi: AuctionHouseABI.abi,
    functionName: "getTotalAuctions",
  });
}

export function useGetDeposit(auctionId: bigint | undefined, bidder: `0x${string}` | undefined) {
  return useReadContract({
    address: AUCTION_HOUSE_ADDRESS,
    abi: AuctionHouseABI.abi,
    functionName: "getDeposit",
    args: auctionId !== undefined && bidder ? [auctionId, bidder] : undefined,
    query: {
      enabled: auctionId !== undefined && !!bidder,
    },
  });
}

export function useCreateAuction() {
  const { writeContract, data: hash, error, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const createAuction = (
    nftContract: `0x${string}`,
    tokenId: bigint,
    startingBid: bigint,
    durationDays: bigint
  ) => {
    writeContract({
      address: AUCTION_HOUSE_ADDRESS,
      abi: AuctionHouseABI.abi,
      functionName: "createAuction",
      args: [nftContract, tokenId, startingBid, durationDays],
    });
  };

  return {
    createAuction,
    hash,
    error,
    isPending,
    isConfirming,
    isSuccess,
  };
}

export function usePlaceBid() {
  const { writeContract, data: hash, error, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const placeBid = (auctionId: bigint, bidAmount: bigint, depositAmount: bigint) => {
    writeContract({
      address: AUCTION_HOUSE_ADDRESS,
      abi: AuctionHouseABI.abi,
      functionName: "placeBid",
      args: [auctionId, bidAmount],
      value: depositAmount,
    });
  };

  return {
    placeBid,
    hash,
    error,
    isPending,
    isConfirming,
    isSuccess,
  };
}

export function useEndAuction() {
  const { writeContract, data: hash, error, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const endAuction = (auctionId: bigint) => {
    writeContract({
      address: AUCTION_HOUSE_ADDRESS,
      abi: AuctionHouseABI.abi,
      functionName: "endAuction",
      args: [auctionId],
    });
  };

  return {
    endAuction,
    hash,
    error,
    isPending,
    isConfirming,
    isSuccess,
  };
}

export function usePurchaseNFT() {
  const { writeContract, data: hash, error, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const purchaseNFT = (auctionId: bigint, paymentAmount: bigint) => {
    writeContract({
      address: AUCTION_HOUSE_ADDRESS,
      abi: AuctionHouseABI.abi,
      functionName: "purchaseNFT",
      args: [auctionId],
      value: paymentAmount,
    });
  };

  return {
    purchaseNFT,
    hash,
    error,
    isPending,
    isConfirming,
    isSuccess,
  };
}

export function useWithdrawDeposit() {
  const { writeContract, data: hash, error, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const withdrawDeposit = (auctionId: bigint) => {
    writeContract({
      address: AUCTION_HOUSE_ADDRESS,
      abi: AuctionHouseABI.abi,
      functionName: "withdrawDeposit",
      args: [auctionId],
    });
  };

  return {
    withdrawDeposit,
    hash,
    error,
    isPending,
    isConfirming,
    isSuccess,
  };
}

export function useReclaimNFT() {
  const { writeContract, data: hash, error, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const reclaimNFT = (auctionId: bigint) => {
    writeContract({
      address: AUCTION_HOUSE_ADDRESS,
      abi: AuctionHouseABI.abi,
      functionName: "reclaimNFT",
      args: [auctionId],
    });
  };

  return {
    reclaimNFT,
    hash,
    error,
    isPending,
    isConfirming,
    isSuccess,
  };
}
