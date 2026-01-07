"use client";

import { memo } from "react";
import type { NormalizedResult } from "@/types/normalized";
import SummaryTabs from "./SummaryTabs";

type Props = {
  norm: NormalizedResult;
};

function RightColumnComponent({ norm }: Props) {
  return (
    <div className="border-border bg-card flex h-full flex-col rounded-lg border p-4">
      <SummaryTabs norm={norm} />
    </div>
  );
}

export default memo(RightColumnComponent);
