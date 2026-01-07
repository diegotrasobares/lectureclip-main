"use client";

import { useMemo, useState } from "react";
import type { TranscriptSeg, TimePoint } from "@/types/normalized";

type MediaTabsProps = {
  transcript?: TranscriptSeg[];
  timeline?: TimePoint[];
  currentTime?: number;
  onSeek?: (seconds: number) => void;
};

function formatSecondsToTimestamp(s: number): string {
  if (!Number.isFinite(s)) return "00:00";
  const total = Math.max(0, Math.floor(s));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;

  const mm = m.toString().padStart(2, "0");
  const ss = sec.toString().padStart(2, "0");

  if (h > 0) {
    return `${h.toString().padStart(2, "0")}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

function parseTimestamp(ts: string): number {
  if (!ts) return 0;
  const parts = ts.split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return 0;

  if (parts.length === 1) {
    return parts[0];
  }
  if (parts.length === 2) {
    const [m, s] = parts;
    return m * 60 + s;
  }
  const [h, m, s] = parts;
  return h * 3600 + m * 60 + s;
}

export default function MediaTabs({ transcript, timeline, currentTime, onSeek }: MediaTabsProps) {
  const [tab, setTab] = useState<"transcript" | "timestamps">("transcript");

  const enrichedTranscript = useMemo(() => {
    if (!Array.isArray(transcript)) return [];
    return transcript.map((seg, idx) => {
      const start = Number(seg.start) || 0;
      const end = typeof seg.end === "number" && Number.isFinite(seg.end) ? seg.end : start + 3;
      const isActive = typeof currentTime === "number" && currentTime >= start && currentTime < end;

      return {
        ...seg,
        start,
        end,
        isActive,
        label: formatSecondsToTimestamp(start),
        key: idx,
      };
    });
  }, [transcript, currentTime]);

  const normalizedTimeline = useMemo(() => {
    if (!Array.isArray(timeline)) return [];
    return timeline.map((tp, idx) => {
      const seconds = parseTimestamp(tp.timestamp);
      return {
        ...tp,
        seconds,
        label: tp.timestamp || formatSecondsToTimestamp(seconds),
        key: idx,
      };
    });
  }, [timeline]);

  const hasTranscript = enrichedTranscript.length > 0;
  const hasTimeline = normalizedTimeline.length > 0;

  if (!hasTranscript && !hasTimeline) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-600">
        No transcript or timestamp summary available for this file.
      </div>
    );
  }

  return (
    <div className="mt-4 flex h-[85vh] flex-col gap-4">
      <div className="flex gap-2 border-b border-gray-200">
        {hasTranscript && (
          <button
            type="button"
            onClick={() => setTab("transcript")}
            className={`rounded-t px-4 py-2 text-sm font-medium ${
              tab === "transcript" ? "bg-blue-100 text-blue-700" : "bg-white text-gray-700"
            }`}
          >
            Transcript
          </button>
        )}
        {hasTimeline && (
          <button
            type="button"
            onClick={() => setTab("timestamps")}
            className={`rounded-t px-4 py-2 text-sm font-medium ${
              tab === "timestamps" ? "bg-green-100 text-green-700" : "bg-white text-gray-700"
            }`}
          >
            Timestamps
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto rounded-b-lg border border-gray-200 bg-white p-4">
        {tab === "transcript" && hasTranscript && (
          <div className="space-y-2 text-sm">
            {enrichedTranscript.map((seg) => (
              <div
                key={seg.key}
                className={`flex cursor-pointer gap-3 rounded-md px-2 py-1 ${
                  seg.isActive ? "bg-blue-50" : "hover:bg-gray-50"
                }`}
                onClick={() => onSeek && onSeek(seg.start)}
              >
                <span className="mt-0.5 shrink-0 font-mono text-xs text-gray-500">{seg.label}</span>
                <p className="text-gray-800">{seg.text}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "timestamps" && hasTimeline && (
          <div className="space-y-3 text-sm">
            {normalizedTimeline.map((tp) => (
              <button
                key={tp.key}
                type="button"
                className="flex w-full cursor-pointer items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-left hover:bg-gray-100"
                onClick={() => onSeek && onSeek(tp.seconds)}
              >
                <span className="mt-0.5 shrink-0 rounded-full bg-white px-2 py-0.5 font-mono text-xs text-gray-600 shadow-sm">
                  {tp.label}
                </span>
                <div>
                  <p className="text-gray-900">{tp.summary}</p>
                  {tp.emoji && <p className="mt-1 text-lg leading-none">{tp.emoji}</p>}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
