import { useState } from "react";
import { useAuth } from "./useAuth";

export function useFlashcardsRefresh() {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const refresh = async (jobId: string) => {
    setLoading(true);
    try {
      const res = await fetch(`api/flashcards/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, userId: user?.sub }),
      });
      const data = await res.json();
      return data.flashcards || [];
    } finally {
      setLoading(false);
    }
  };

  return { refresh, loading };
}
