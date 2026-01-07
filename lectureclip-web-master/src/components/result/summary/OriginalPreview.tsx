"use client";

import type { NormalizedResult } from "@/types/normalized";
import { Worker, Viewer } from "@react-pdf-viewer/core";
import "@react-pdf-viewer/core/lib/styles/index.css";
import { useState, useEffect, useRef, memo } from "react";
import dynamic from "next/dynamic";

const DocViewer = dynamic(() => import("@cyntler/react-doc-viewer").then((m) => m.default), {
  ssr: false,
});

type Props = {
  norm: NormalizedResult;
  onVideoRef?: (ref: HTMLVideoElement | null) => void;
};

function OriginalPreviewComponent({ norm, onVideoRef }: Props) {
  const { original, type } = norm;
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;

    // If presignedUrl exists, use it directly without creating blob
    if (original.presignedUrl) {
      hasInitialized.current = true;
      setBlobUrl(original.presignedUrl);
      return;
    }

    if (!original.s3Key) return;
    hasInitialized.current = true;

    setIsLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/file?key=${encodeURIComponent(original.s3Key!)}`);
        if (!res.ok) throw new Error(`Failed to load: ${res.status}`);

        const blob = await res.blob();
        setBlobUrl(URL.createObjectURL(blob));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading file");
      } finally {
        setIsLoading(false);
      }
    })();

    return () => {
      if (blobUrl && !original.presignedUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [original.s3Key, original.presignedUrl, blobUrl]);

  const isPDF = original.fileType === "pdf";
  const isDOCX = original.fileType === "docx";
  const isTXT = original.fileType === "txt";
  const isAudio = original.fileType === "mp3";
  const isVideo = original.fileType === "mp4";

  return (
    <div className="bg-background flex h-full flex-col gap-3 rounded-lg p-3 dark:bg-slate-900">
      <h3 className="text-foreground text-sm font-semibold">Original file</h3>

      {error && !isAudio && !isVideo && (
        <div className="text-destructive bg-destructive/10 border-destructive/30 rounded border p-2 text-xs">
          {error}
        </div>
      )}

      {isPDF && blobUrl && (
        <div className="border-border min-h-0 flex-1 overflow-y-auto rounded-lg border bg-white dark:bg-slate-800">
          <Worker workerUrl="https://unpkg.com/pdfjs-dist@3.4.120/build/pdf.worker.min.js">
            <Viewer fileUrl={blobUrl} />
          </Worker>
        </div>
      )}

      {isDOCX && blobUrl && (
        <div className="border-border min-h-0 flex-1 overflow-y-auto rounded-lg border bg-white dark:bg-slate-800">
          <DocViewer
            documents={[{ uri: blobUrl, fileType: "docx" }]}
            style={{ width: "100%", height: "100%" }}
          />
        </div>
      )}

      {isTXT && (
        <div className="border-border h-96 overflow-y-auto rounded-lg border bg-white p-4 dark:bg-slate-800">
          <pre className="text-foreground text-sm leading-relaxed break-words whitespace-pre-wrap">
            {original.originalText || "Loading..."}
          </pre>
        </div>
      )}

      {isAudio && (
        <audio
          controls
          src={blobUrl || undefined}
          className="border-border w-full rounded-lg border"
          preload="metadata"
        />
      )}

      {isVideo && (
        <div
          className="border-border relative flex items-center justify-center overflow-hidden rounded-lg border bg-black"
          style={{ aspectRatio: "16 / 9" }}
        >
          <video
            ref={onVideoRef}
            controls
            src={blobUrl || undefined}
            className="h-full w-full object-contain"
            preload="metadata"
          />
        </div>
      )}
    </div>
  );
}

export default memo(OriginalPreviewComponent);
