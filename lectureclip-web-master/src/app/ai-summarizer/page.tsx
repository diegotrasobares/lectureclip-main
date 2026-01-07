"use client";

import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import AiSummarizerContent from "./content";
// Im using Suspense here to lazy load the content and show a skeleton while loading as content can take a bit of time to load
export default function AiSummarizerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center">
          <Skeleton className="h-96 w-full max-w-4xl" />
        </div>
      }
    >
      <AiSummarizerContent />
    </Suspense>
  );
}
