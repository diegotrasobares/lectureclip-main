"use client";

import { useUserFiles } from "@/hooks/useUserFiles";
import { FilesTable } from "./FilesTable";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardContentProps {
  userId: string | undefined;
}

export default function DashboardContent({ userId }: DashboardContentProps) {
  const { files, loading, error, refetch } = useUserFiles(userId);

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-12 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="border-destructive bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
        <p className="font-semibold">Error loading files</p>
        <p className="mt-1 text-xs">{error}</p>
      </div>
    );
  }

  return <FilesTable files={files} onFilesDeleted={refetch} />;
}
