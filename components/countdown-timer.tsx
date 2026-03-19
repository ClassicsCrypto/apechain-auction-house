"use client";

import { useEffect, useState } from "react";
import { calculateTimeRemaining, formatTimeRemaining } from "@/lib/utils";

interface CountdownTimerProps {
  endTime: bigint;
  onExpire?: () => void;
}

export function CountdownTimer({ endTime, onExpire }: CountdownTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState(calculateTimeRemaining(endTime));

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = calculateTimeRemaining(endTime);
      setTimeRemaining(remaining);

      if (remaining.isExpired && onExpire) {
        onExpire();
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [endTime, onExpire]);

  if (timeRemaining.isExpired) {
    return <span className="text-red-500 font-semibold">Auction Ended</span>;
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-500">Ends in:</span>
      <span className="font-mono font-semibold">{formatTimeRemaining(timeRemaining)}</span>
    </div>
  );
}
