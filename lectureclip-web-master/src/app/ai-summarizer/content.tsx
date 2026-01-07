"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

// Lazy load to increase performance, I load these only when the user clicks the respective tab
const PodcastCreator = dynamic(() => import("@/components/result/podcast/PodcastCreator"), {
  loading: () => <Skeleton className="h-40 w-full" />,
});

const FlashCardsTab = dynamic(() => import("@/components/result/flashcards/FlashCardsTab"), {
  loading: () => <Skeleton className="h-40 w-full" />,
});

const QuizTab = dynamic(
  () => import("@/components/result/quizzes/QuizTab").then((mod) => ({ default: mod.QuizTab })),
  { loading: () => <Skeleton className="h-40 w-full" /> }
);

import { ResultLayout } from "@/components/result/summary/ResultLayout";
import LeftColumn from "@/components/result/summary/LeftColumn";
import RightColumn from "@/components/result/summary/RightColumn";
import LoadingPage from "@/components/LoadingPage";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { normalizeJobJson } from "@/lib/normalizeResult";
import type { NormalizedResult } from "@/types/normalized";
import Actions from "@/components/result/Actions";
import { useAuth } from "@/hooks";
import { useExistingNarration } from "@/hooks/useExistingNarration";
import { useJobPolling } from "@/hooks/useJobPolling";

export default function AiSummarizerContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const jobId = searchParams.get("jobId") || "";
  const { user } = useAuth();
  const { job, loading, error: pollingError, accessDenied } = useJobPolling(jobId);
  const [norm, setNorm] = useState<NormalizedResult | null>(null);
  const [activeTab, setActiveTab] = useState<string>("summary");

  const [loadingNorm, setLoadingNorm] = useState(false);
  const [normError, setNormError] = useState<string | null>(null);

  const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

  // Check for existing narrations (created before)
  const { narrationUrl: existingNarrationUrl } = useExistingNarration(
    activeTab === "podcast" && job?.jobId ? job.jobId : null
  );

  // Redirect immediately if access denied
  useEffect(() => {
    if (accessDenied) {
      router.push("/");
    }
  }, [accessDenied, router]);

  // Process job data
  useEffect(() => {
    if (!job || job.status !== "done" || !job.downloadUrl) {
      return;
    }

    setLoadingNorm(true);

    const processJob = async () => {
      try {
        let downloadUrl = job.downloadUrl!;
        console.log("Processing job download URL:", downloadUrl);
        // Getting presigned URL instead of passing through API (avoids the ERROR talked in points 3.2.4)
        if (downloadUrl.includes("s3.amazonaws.com")) {
          const urlObj = new URL(downloadUrl);
          const pathKey = urlObj.pathname.replace(/^\//, "");
          const presignedRes = await fetch(
            `/api/signed-url?key=${encodeURIComponent(pathKey)}&jobId=${job.jobId}`
          );
          if (presignedRes.ok) {
            const { presignedUrl } = await presignedRes.json();
            console.log("Obtained presigned URL:", presignedUrl);
            downloadUrl = presignedUrl;
          } else {
            downloadUrl = `/api/file?key=${encodeURIComponent(pathKey)}`;
          }
        }

        let gotNorm = false;
        try {
          const res = await fetch(downloadUrl);
          const ct = (res.headers.get("content-type") || "").toLowerCase();
          if (ct.includes("application/json")) {
            const raw = await res.json();
            const n = normalizeJobJson(job.jobId!, raw);

            if (n.type === "text" && n.original.s3Key && (raw as any).file_type) {
              n.original.s3Key = `uploads/${(raw as any).file_key}.${(raw as any).file_type}`;
            }

            if ((raw as any).original_file) {
              const originalFileKey = (raw as any).original_file;
              const originalPresignedRes = await fetch(
                `/api/signed-url?key=${encodeURIComponent(originalFileKey)}&jobId=${job.jobId}`
              );
              if (originalPresignedRes.ok) {
                const { presignedUrl: originalPresignedUrl } = await originalPresignedRes.json();
                n.original.presignedUrl = originalPresignedUrl;
              }
            } else if (n.original.s3Key) {
              const presignedRes = await fetch(
                `/api/signed-url?key=${encodeURIComponent(n.original.s3Key)}&jobId=${job.jobId}`
              );
              if (presignedRes.ok) {
                const { presignedUrl } = await presignedRes.json();
                n.original.presignedUrl = presignedUrl;
              }
            }

            setNorm(n);
            gotNorm = true;
          }
        } catch {
          setNormError("Failed to fetch or parse JSON result");
        }

        if (!gotNorm) {
          setNormError("Could not parse job result");
        }
      } catch (err) {
        console.error("Error processing job!:", err);
        setNormError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoadingNorm(false);
      }
    };

    processJob();
  }, [job]);

  const basePodcastText = useMemo(() => {
    if (!norm) return "";
    const strip = (t: string) => t.replace(/<[^>]+>/g, "");
    let fromSections = "";
    if (norm.sections) {
      const parts = [];
      for (let i = 0; i < norm.sections.length; i++) {
        const section = norm.sections[i];
        const cleanedHtml = strip(section.html ?? "");
        if (section.title) {
          parts.push(section.title + "\n" + cleanedHtml);
        } else {
          parts.push(cleanedHtml);
        }
      }
      fromSections = parts.join("\n\n");
    }
    const fromBullets = norm.keyPoints?.map((k) => k.text).join("\n\n") || "";
    return (fromSections || fromBullets).trim();
  }, [norm]);

  // Show loading while polling for the job
  if (loading && !job) return <LoadingPage jobId={jobId} />;

  if (pollingError) return <div className="text-destructive p-8 text-center">{pollingError}</div>;
  if (normError) return <div className="text-destructive p-8 text-center">{normError}</div>;
  if (!job) return <div className="text-foreground p-8 text-center">No job data</div>;

  const headerTitle = norm?.mainTitle || job.fileName || "Summary";
  const language = norm?.language ?? "en";
  const isVideo = norm?.type === "video";

  return (
    <div className="bg-background mx-auto min-h-screen w-full max-w-7xl space-y-6 p-4">
      <div className="border-border border-b pb-3">
        <h1 className="text-foreground text-2xl font-bold">{headerTitle}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Original file: {norm?.originalFileName ?? job.fileName}
        </p>
        <p className="text-muted-foreground mt-1 text-xs">Detected language: {language}</p>
        <Actions norm={norm!} />
      </div>

      {!user && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950">
          <p className="text-sm text-amber-800 dark:text-amber-200">
            💾 <strong>Guest mode:</strong> Files are <b>not public</b> and <b>cannot be shared</b>{" "}
            and audio
            <b>won't be saved</b> after page reload.{""}
            <a
              href="/auth/login?screen_hint=signup"
              className="font-semibold underline hover:no-underline"
            >
              {" "}
              Sign up
            </a>{" "}
            to save your work.
            <br></br>
          </p>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList>
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="podcast">Podcast Creator</TabsTrigger>
          <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
          <TabsTrigger value="quizzes">Quizzes</TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="mt-4">
          {!norm && (
            <div className="border-border bg-secondary/50 text-muted-foreground rounded-lg border p-6 text-sm">
              The file is still being processed. This page will update automatically.
            </div>
          )}

          {norm && (
            <ResultLayout left={<LeftColumn norm={norm} />} right={<RightColumn norm={norm} />} />
          )}
        </TabsContent>

        {/* TAB: Podcast Creator */}
        <TabsContent value="podcast" className="mt-4">
          {job?.jobId ? (
            <PodcastCreator
              apiBase={API_BASE}
              jobId={job.jobId!}
              fileKey={norm?.original.s3Key ?? ""}
              text={basePodcastText}
              lang={language}
              existingAudioUrl={existingNarrationUrl || undefined}
              file_name={norm?.originalFileName || "Name Unknown"}
            />
          ) : (
            <div className="border-border bg-secondary/50 text-muted-foreground rounded-lg border p-6 text-sm">
              Wait for processing to finish to generate the podcast.
            </div>
          )}
        </TabsContent>

        {/* TAB: Flashcards */}
        <TabsContent value="flashcards" className="mt-4">
          {norm?.flashcards && norm.flashcards.length > 0 ? (
            <FlashCardsTab flashcards={norm.flashcards} jobId={job?.jobId} />
          ) : (
            <div className="border-border bg-secondary/50 text-muted-foreground rounded-lg border p-6 text-sm">
              No flashcards available for this content.
            </div>
          )}
        </TabsContent>

        {/* TAB: Quizzes */}
        <TabsContent value="quizzes" className="mt-4">
          {norm?.quizzes && norm.quizzes.length > 0 ? (
            <QuizTab quizzes={norm.quizzes} jobId={job?.jobId} />
          ) : (
            <div className="border-border bg-secondary/50 text-muted-foreground rounded-lg border p-6 text-sm">
              No quizzes available for this content.
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
