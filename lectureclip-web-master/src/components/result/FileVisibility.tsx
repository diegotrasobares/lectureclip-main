"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Globe, Lock, Loader2 } from "lucide-react";
import { useFileVisibility } from "@/hooks/useFileVisibility";
import { useAuth } from "@/hooks/useAuth";

interface FileVisibilityProps {
  jobId: string;
  initialPublic?: boolean;
  onVisibilityChange?: (isPublic: boolean) => void;
}

export default function FileVisibility({
  jobId,
  initialPublic = false,
  onVisibilityChange,
}: FileVisibilityProps) {
  const [isPublic, setIsPublic] = useState(initialPublic);
  const [showingTooltip, setShowingTooltip] = useState(false);
  const { updateFileVisibility, isUpdating, error } = useFileVisibility();
  const { user, loading: isAuthLoading } = useAuth();

  const canChangeVisibility = user !== null && !isAuthLoading;

  const handleToggleVisibility = async () => {
    try {
      const newPublicState = !isPublic;
      await updateFileVisibility(jobId, newPublicState);
      setIsPublic(newPublicState);
      onVisibilityChange?.(newPublicState);
    } catch (err) {
      console.error("Error updating visibility:", err);
    }
  };

  if (error) {
    return (
      <div className="flex items-center gap-2 text-sm text-red-600">
        <Lock className="h-4 w-4" />
        Error: {error}
      </div>
    );
  }

  return (
    <div className="relative">
      <Button
        onClick={handleToggleVisibility}
        disabled={isUpdating || !canChangeVisibility}
        variant={isPublic ? "outline" : "secondary"}
        className={`flex items-center gap-2 ${isPublic ? "border-green-500 text-green-700" : "border-gray-400"}`}
        onMouseEnter={() => setShowingTooltip(true)}
        onMouseLeave={() => setShowingTooltip(false)}
        title={
          isPublic
            ? "Click to make private (only you can see)"
            : "Click to make public (anyone can see)"
        }
      >
        {isUpdating ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isPublic ? (
          <Globe className="h-4 w-4 text-green-600" />
        ) : (
          <Lock className="h-4 w-4" />
        )}
        {isPublic ? "Public" : "Private"}
      </Button>

      {showingTooltip && (
        <div className="absolute bottom-full left-0 mb-2 rounded bg-gray-800 px-2 py-1 text-xs whitespace-nowrap text-white">
          {isPublic ? "Anyone can view" : "Only you can view"}
        </div>
      )}

      {!canChangeVisibility && !isAuthLoading && (
        <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
          <Lock className="h-3 w-3" />
          {isPublic ? "Public" : "Private"}
        </div>
      )}
    </div>
  );
}
