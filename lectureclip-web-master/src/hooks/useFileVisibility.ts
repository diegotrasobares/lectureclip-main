
import { useState } from "react";
import { useAuth } from "./useAuth";

export function useFileVisibility() {
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const updateFileVisibility = async (jobId: string, isPublic: boolean) => {
    setIsUpdating(true);
    setError(null);

    try {
      const res = await fetch(`/api/jobs/${jobId}/visibility`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          public: isPublic,
          userId: user?.sub,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || `Error updating visibility (${res.status})`);
      }

      const data = await res.json();
      return data;
    } catch (err: any) {
      const message = err?.message || "Unknown error";
      setError(message);
      throw err;
    } finally {
      setIsUpdating(false);
    }
  };

  return { updateFileVisibility, isUpdating, error };
}
