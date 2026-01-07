"use client";

import { memo, useState, useEffect } from "react";
import type { NormalizedResult } from "@/types/normalized";
import OriginalPreview from "./OriginalPreview";
import TranscriptTimeline from "./TranscriptTimeline";

type Props = {
  norm: NormalizedResult;
};

function LeftColumnComponent({ norm }: Props) {
  const [currentTime, setCurrentTime] = useState(0);
  const [videoRef, setVideoRef] = useState<HTMLVideoElement | null>(null);
  const showTranscriptTimeline = norm.type === "audio" || norm.type === "video";

  useEffect(() => {
    if (!videoRef) return;

    const handleTimeUpdate = () => {
      setCurrentTime(videoRef.currentTime);
    };

    videoRef.addEventListener("timeupdate", handleTimeUpdate);
    return () => videoRef.removeEventListener("timeupdate", handleTimeUpdate);
  }, [videoRef]);

  return (
    <div className="bg-background flex h-full flex-col gap-4 overflow-hidden rounded-lg p-3 dark:bg-slate-900">
      <div className="min-h-0 flex-1 overflow-hidden">
        <OriginalPreview norm={norm} onVideoRef={setVideoRef} />
      </div>
      {showTranscriptTimeline && (
        <TranscriptTimeline
          transcript={norm.transcript}
          timeline={norm.timeline}
          currentTime={currentTime}
          videoRef={videoRef || undefined}
        />
      )}
    </div>
  );
}

export default memo(LeftColumnComponent);
