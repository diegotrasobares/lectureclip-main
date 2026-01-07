"use client";

import { useSearchParams } from "next/navigation";
import LoadingPage from "@/components/LoadingPage";
import { Suspense } from "react";

function LoadingPageContent() {
  const searchParams = useSearchParams();
  const jobId = searchParams.get("jobId");

  if (!jobId) {
    return (
      <main className="bg-background flex min-h-screen items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-foreground mb-2 text-2xl font-bold">Invalid Job ID</h1>
          <p className="text-muted-foreground">Please upload a file first</p>
        </div>
      </main>
    );
  }

  return <LoadingPage jobId={jobId} />;
}

export default function LoadingRoute() {
  return (
    <Suspense
      fallback={
        <main className="bg-background flex min-h-screen items-center justify-center p-4">
          <div className="text-center">
            <h1 className="text-foreground mb-2 text-2xl font-bold">Loading...</h1>
          </div>
        </main>
      }
    >
      <LoadingPageContent />
    </Suspense>
  );
}
