"use client";

import { memo, useState, useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TranscriptSeg, TimePoint } from "@/types/normalized";

type Props = {
  transcript?: TranscriptSeg[];
  timeline?: TimePoint[];
  currentTime?: number;
  onSeek?: (seconds: number) => void;
  videoRef?: HTMLVideoElement | null;
};

function TranscriptTimelineComponent({
  transcript = [],
  timeline = [],
  currentTime = 0,
  onSeek,
  videoRef,
}: Props) {
  const [tab, setTab] = useState<"transcript" | "timestamps">("transcript");

  const hasTranscript = transcript.length > 0;
  const hasTimeline = timeline.length > 0;

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const parseTimestampToSeconds = (timestamp: string): number => {
    const parts = timestamp.split(":").map((p) => parseInt(p, 10));
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    } else if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    return 0;
  };

  if (!hasTranscript && !hasTimeline) {
    return null;
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => setTab(value as "transcript" | "timestamps")}
      className="flex w-full flex-col"
    >
      <TabsList className="grid w-full grid-cols-2">
        {hasTranscript && <TabsTrigger value="transcript">Transcript</TabsTrigger>}
        {hasTimeline && <TabsTrigger value="timestamps">Timestamps</TabsTrigger>}
      </TabsList>

      {tab === "transcript" && hasTranscript && (
        <TabsContent
          value="transcript"
          className="border-border bg-card max-h-80 space-y-2 overflow-y-auto rounded-b-lg border border-t-0 p-3 dark:bg-slate-800"
        >
          {transcript.map((seg, idx) => {
            const isActive = currentTime >= seg.start && currentTime < (seg.end ?? Infinity);
            return (
              <div
                key={idx}
                onClick={() => {
                  onSeek?.(seg.start);
                  if (videoRef) {
                    videoRef.currentTime = seg.start;
                  }
                }}
                className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 text-sm transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-secondary text-foreground"
                }`}
              >
                <span className="min-w-12 shrink-0 font-mono font-semibold">
                  {formatTime(seg.start)}
                </span>
                <p className="flex-1">{seg.text}</p>
              </div>
            );
          })}
        </TabsContent>
      )}

      {tab === "timestamps" && hasTimeline && (
        <TabsContent
          value="timestamps"
          className="border-border bg-card max-h-80 space-y-2 overflow-y-auto rounded-b-lg border border-t-0 p-3 dark:bg-slate-800"
        >
          {timeline.map((tp, idx) => {
            const seekSeconds = parseTimestampToSeconds(tp.timestamp);
            return (
              <div
                key={idx}
                onClick={() => {
                  onSeek?.(seekSeconds);
                  if (videoRef) {
                    videoRef.currentTime = seekSeconds;
                  }
                }}
                className="border-border bg-background hover:bg-secondary flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                <span className="bg-primary text-primary-foreground flex shrink-0 flex-col items-center rounded px-2 py-1 font-mono text-xs font-semibold">
                  {tp.emoji && <p className="mt-1 text-lg">{tp.emoji}</p>}
                  <p>{tp.timestamp}</p>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-foreground text-sm">{tp.summary}</p>
                </div>
              </div>
            );
          })}
        </TabsContent>
      )}
    </Tabs>
  );
}

export default memo(TranscriptTimelineComponent);
