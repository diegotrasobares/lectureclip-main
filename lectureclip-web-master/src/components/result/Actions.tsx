"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Share2, CheckCircle } from "lucide-react";
import type { NormalizedResult } from "@/types/normalized";
import { usePdfExport } from "@/hooks/usePdfExport";
import { useAuth } from "@/hooks";
import FileVisibility from "./FileVisibility";

interface ActionsProps {
  norm: NormalizedResult;
}

export default function Actions({ norm }: ActionsProps) {
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const { generatePdf } = usePdfExport();
  const { user } = useAuth();

  const handleDownloadOriginal = async () => {
    if (!norm.original.presignedUrl) {
      alert("Original file not available");
      return;
    }

    try {
      const response = await fetch(norm.original.presignedUrl);
      if (!response.ok) throw new Error("Download failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = norm.originalFileName || `original_file`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Download error:", err);
      alert("Failed to download file");
    }
  };

  const handleDownloadSummaryPdf = async () => {
    try {
      await generatePdf(
        {
          mainTitle: norm.mainTitle,
          keyPoints: norm.keyPoints,
          sections: norm.sections,
        },
        `${norm.mainTitle || "summary"}.pdf`
      );
    } catch (err) {
      console.error("Download error:", err);
      alert("Failed to download summary as PDF");
    }
  };

  const handleShareLink = async () => {
    try {
      const shareLink = `${window.location.origin}/ai-summarizer?jobId=${norm.jobId}`;
      await navigator.clipboard.writeText(shareLink);
      setShareLinkCopied(true);
      setTimeout(() => setShareLinkCopied(false), 2000);
    } catch (err) {
      console.error("Error copying share link:", err);
      alert("Failed to copy link");
    }
  };

  return (
    <div className="my-4 flex flex-col space-y-4">
      {norm && (
        <div className="flex items-center gap-2 border-b pb-2">
          <FileVisibility jobId={norm.jobId} initialPublic={false} />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={handleDownloadOriginal}
          variant="outline"
          className="flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          Original
        </Button>

        <Button
          onClick={handleDownloadSummaryPdf}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
        >
          <Download className="h-4 w-4" />
          Summary PDF
        </Button>
        <Button
          onClick={handleShareLink}
          variant="secondary"
          className="flex items-center gap-2"
          disabled={!user}
        >
          {shareLinkCopied ? (
            <>
              <CheckCircle className="h-4 w-4 text-green-600" />
              Link Copied!
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              Copy Share Link
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
