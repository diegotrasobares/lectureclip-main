"use client";

import { useEffect, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { useJobPolling } from "@/hooks/useJobPolling";
import { useRouter } from "next/navigation";

interface LoadingPageProps {
  jobId: string;
}

export default function LoadingPage({ jobId }: LoadingPageProps) {
  const router = useRouter();
  const { job, error, accessDenied } = useJobPolling(jobId);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("Starting...");
  const [stage, setStage] = useState(0);
  const [isOptimizing, setIsOptimizing] = useState(false);

  useEffect(() => {
    if (job && job.status === "done") {
      setTimeout(() => {
        router.push(`/ai-summarizer?jobId=${jobId}`);
      }, 500);
    }
  }, [job, jobId, router]);

  useEffect(() => {
    if (accessDenied) {
      setTimeout(() => {
        router.push("/");
      }, 2000);
    }
  }, [accessDenied, router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const optimizingFlag = sessionStorage.getItem("isOptimizing");
      if (optimizingFlag === "true") {
        setIsOptimizing(true);
      }
    }
  }, []);

  useEffect(() => {
    if (!job) {
      if (isOptimizing) {
        setProgress(10);
        setStatusMessage("Optimizing your file...");
        setStage(0);
      } else {
        setProgress(20);
        setStatusMessage("Uploading your file...");
        setStage(1);
      }
      return;
    }

    if (isOptimizing) {
      setIsOptimizing(false);
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("isOptimizing");
      }
    }

    let newProgress = 0;
    let newStage = 0;
    let newMessage = "Uploading your file";

    switch (job.status) {
      case "pending":
        newProgress = 60;
        newStage = 2;
        newMessage = "Processing your file...";
        break;
      case "done":
        newProgress = 100;
        newStage = 4;
        newMessage = "Ready to go!";
        break;
      case "error":
        newProgress = 0;
        newMessage = "Error processing file";
        break;
      default:
        newProgress = 40;
        newMessage = "Uploading your file...";
    }

    setProgress(newProgress);
    setStatusMessage(newMessage);
    setStage(newStage);
  }, [job, isOptimizing]);

  return (
    <main className="bg-background flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        {accessDenied && (
          <>
            <div className="mb-8 flex justify-center">
              <div className="text-6xl">🚫</div>
            </div>
            <h1 className="text-foreground mb-4 text-center text-2xl font-bold">
              Access Denied. Sorry... :(
            </h1>
            <p className="text-muted-foreground mb-4 text-center">
              {error || "You don't have permission to view this file"}
            </p>
            <p className="text-muted-foreground text-center text-sm">Redirecting...</p>
          </>
        )}

        {error && !accessDenied && (
          <>
            <div className="mb-8 flex justify-center">
              <div className="text-6xl">⚠️</div>
            </div>
            <h1 className="text-foreground mb-4 text-center text-2xl font-bold">Error</h1>
            <p className="text-muted-foreground text-center">{error}</p>
          </>
        )}

        {!accessDenied && !error && (
          <>
            <div className="mb-8 flex justify-center">
              <video
                autoPlay
                loop
                muted
                playsInline
                className="h-100 w-100 object-contain"
                style={{
                  WebkitUserSelect: "none",
                  userSelect: "none",
                  WebkitTouchCallout: "none",
                }}
              >
                <source src="/loading.mp4" type="video/mp4" />
                <div className="border-primary/20 border-t-primary h-24 w-24 animate-spin rounded-full border-4" />
              </video>
              <div
                id="fallback-spinner"
                className="border-primary/20 border-t-primary h-24 w-24 animate-spin rounded-full border-4"
                style={{
                  display: "none",
                }}
              />
            </div>

            <h1 className="text-foreground mb-6 text-center text-2xl font-bold">{statusMessage}</h1>

            <div className="space-y-3">
              <Progress value={progress} className="h-3" />
              <p className="text-muted-foreground text-center text-sm">{progress}%</p>
            </div>

            {job?.status === "error" && (
              <div className="bg-destructive/10 border-destructive/50 mt-6 rounded-lg border p-4">
                <p className="text-destructive text-sm">
                  {job.error || "An error occurred while processing your file"}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
