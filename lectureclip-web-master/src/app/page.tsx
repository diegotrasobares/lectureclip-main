import UploadDropzone from "@/components/UploadDropZone";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import FeaturesCarousel from "@/components/FeaturesCarousel";

export default function Home() {
  return (
    <main className="bg-background min-h-screen">
      <section className="relative overflow-hidden px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto w-full max-w-7xl">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="flex flex-col gap-6 lg:gap-8">
              <div className="bg-secondary/50 flex w-fit items-center gap-2 rounded-full border px-3 py-1.5">
                <div className="bg-primary h-2 w-2 rounded-full" />
                <span className="text-muted-foreground text-sm font-medium">Powered by AI</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
                  <span className="bg-gradient-to-r from-purple-600 via-violet-500 to-sky-400 bg-clip-text text-transparent">
                    Study in hours
                  </span>
                  , <span className="text-primary">not weeks.</span>
                </h1>
              </div>

              <p className="text-muted-foreground max-w-md text-lg leading-relaxed">
                LectureClip is the AI study tool that helps you ace your exams & crush your homework
                10x faster than traditional methods.
              </p>

              <div className="flex flex-col gap-3 pt-4 sm:flex-row">
                <Button size="lg" className="text-base">
                  <a href="/auth/login?screen_hint=signup" className="flex items-center gap-2">
                    Get Started
                  </a>
                </Button>
                <Button size="lg" variant="outline" className="gap-2 text-base">
                  <Play className="h-4 w-4" />
                  Watch Demo
                </Button>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-6">
              <div className="w-full">
                <UploadDropzone />
              </div>

              <div className="w-full rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950">
                <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-200">
                  <strong>⚠️ Educational Tool:</strong> LectureClip is an AI-powered study aid.
                  Always review results carefully and verify information against original sources.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-16 w-full">
            <FeaturesCarousel />
          </div>
        </div>
      </section>
    </main>
  );
}
