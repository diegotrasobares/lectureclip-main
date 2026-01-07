import { useEffect, useState } from "react";
import { JobResult } from "@/types/job";
import { useAuth } from "./useAuth";
import { getOrCreateUserId } from "@/lib/getUserId";

export function useJobPolling(jobId?: string, interval = 5000) {
  const [job, setJob] = useState<JobResult | null>(null);
  const [loading, setLoading] = useState(!!jobId);
  const [error, setError] = useState<string | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const { user, loading: isAuthLoading } = useAuth();

  useEffect(() => {
    if (!jobId) {
      setLoading(false);
      return;
    }
    // This is to avoid exposing information while auth state is loading (IMPORTANT)
    if (isAuthLoading) {
      return;
    }

    let timeoutId: NodeJS.Timeout;
    let isSubscribed = true;

    const verifyAndPoll = async () => {
      try {
        setLoading(true);
        setError(null);
        setAccessDenied(false);

        const userId = await getOrCreateUserId(user?.sub);
        console.log("Polling job", jobId, "with userId:", userId);

        const verifyResponse = await fetch(`/api/jobs/${jobId}/verify-access`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ userId }),
        });

        // If verification fails, STOP EVERYTHING!!!
        if (verifyResponse.status === 403) {
          if (isSubscribed) {
            setAccessDenied(true);
            setError("You don't have permission to view this file");
            setLoading(false);
          }
          return; 
        }
        if (!verifyResponse.ok) {
          throw new Error(`Verification failed: ${verifyResponse.status}`);
        }

        if (!isSubscribed) return;

        const pollJob = async () => {
          if (!isSubscribed) return;

          try {
            const response = await fetch(`/api/jobs/${jobId}`, {
              credentials: "include",
            });

            if (!response.ok) {
              throw new Error("Failed to fetch job");
            }

            const data: JobResult = await response.json();

            if (isSubscribed) {
              setJob(data);
              setError(null);

              if (data.status === "done") {
                setLoading(false);
                return;
              }

              if (isSubscribed) {
                timeoutId = setTimeout(pollJob, interval);
              }
            }
          } catch (err) {
            if (isSubscribed) {
              setError(err instanceof Error ? err.message : "Unknown error");
              setLoading(false);
            }
          }
        };

        await pollJob();
      } catch (err) {
        if (isSubscribed) {
          setError(err instanceof Error ? err.message : "Error verifying access");
          setLoading(false);
        }
      }
    };

    verifyAndPoll();

    return () => {
      isSubscribed = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [jobId, interval, user?.sub, isAuthLoading]);

  return { job, loading, error, accessDenied };
}