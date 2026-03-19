import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatEther, parseEther } from "viem";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatAPE(value: bigint | undefined): string {
  if (!value) return "0";
  return formatEther(value);
}

export function parseAPE(value: string): bigint {
  try {
    return parseEther(value);
  } catch {
    return 0n;
  }
}

export function shortenAddress(address: string | undefined): string {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function calculateTimeRemaining(endTime: bigint): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
} {
  const now = BigInt(Math.floor(Date.now() / 1000));
  const remaining = endTime > now ? Number(endTime - now) : 0;

  if (remaining === 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }

  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  return { days, hours, minutes, seconds, isExpired: false };
}

export function formatTimeRemaining(timeRemaining: ReturnType<typeof calculateTimeRemaining>): string {
  if (timeRemaining.isExpired) return "Expired";

  const parts: string[] = [];
  if (timeRemaining.days > 0) parts.push(`${timeRemaining.days}d`);
  if (timeRemaining.hours > 0) parts.push(`${timeRemaining.hours}h`);
  if (timeRemaining.minutes > 0) parts.push(`${timeRemaining.minutes}m`);
  if (timeRemaining.seconds > 0 && timeRemaining.days === 0) parts.push(`${timeRemaining.seconds}s`);

  return parts.join(" ") || "0s";
}

export function calculateRequiredDeposit(bidAmount: bigint, depositBasisPoints: bigint = 500n): bigint {
  const calculatedDeposit = (bidAmount * depositBasisPoints) / 10000n;
  const minimumDeposit = parseEther("0.01");
  return calculatedDeposit > minimumDeposit ? calculatedDeposit : minimumDeposit;
}
