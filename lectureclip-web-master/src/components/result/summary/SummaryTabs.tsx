"use client";
import { memo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { NormalizedResult } from "@/types/normalized";

type Props = {
  norm: NormalizedResult;
};

function SummaryTabsComponent({ norm }: Props) {
  const [activeTab, setActiveTab] = useState<"summary" | "keypoints">("summary");

  if (!norm.sections?.length) {
    return (
      <div className="border-border bg-secondary/50 text-muted-foreground rounded-lg border p-4 text-center text-sm">
        Could not load the summary.
      </div>
    );
  }

  const hasKeyPoints = norm.type === "text" && norm.keyPoints && norm.keyPoints.length > 0;

  return (
    <div className="flex h-full flex-col space-y-6">
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-900 dark:bg-blue-950">
        <p className="text-xs text-blue-800 dark:text-blue-200">
          <strong>ℹ️ Verify Results:</strong> AI-generated summaries may contain errors. Please
          review against the original content.
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "summary" | "keypoints")}
        className="flex h-full flex-1 flex-col overflow-hidden"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="summary">Summary</TabsTrigger>
          {hasKeyPoints && <TabsTrigger value="keypoints">Key Points</TabsTrigger>}
        </TabsList>

        <TabsContent value="summary" className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-4">
            {norm.sections.map((item, idx) => (
              <div key={idx}>
                <h3
                  className="text-foreground mb-2 text-lg font-semibold text-sky-600"
                  dangerouslySetInnerHTML={{ __html: item.title }}
                ></h3>
                <p
                  className="text-foreground/90 text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: item.html }}
                />
              </div>
            ))}
          </div>
        </TabsContent>

        {hasKeyPoints && (
          <TabsContent value="keypoints" className="min-h-0 flex-1 overflow-y-auto">
            <div className="space-y-3">
              {norm.keyPoints!.map((bp, i) => (
                <div
                  key={i}
                  className="border-border bg-background hover:bg-secondary flex items-start gap-3 rounded-lg border p-3 transition-colors"
                >
                  <span className="mt-0.5 shrink-0 text-lg">{bp.emoji ?? "•"}</span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-foreground text-sm font-medium"
                      dangerouslySetInnerHTML={{ __html: bp.text }}
                    ></p>
                    {bp.reference && (
                      <p className="text-muted-foreground mt-1 text-xs break-words italic">
                        <strong>Reference:</strong> {bp.reference}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

export default memo(SummaryTabsComponent);
