import { useState } from "react";
import { useAuth } from "./useAuth";

export function usePodcastGeneration(apiBase: string) {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioReady, setAudioReady] = useState<boolean>(false);
  const { user } = useAuth();

  const waitUntilAudio = async (url: string, tries = 8, delayMs = 1500): Promise<boolean> => {
    for (let i = 0; i < tries; i++) {
      try {
        const res = await fetch(url, { method: "GET", headers: { Range: "bytes=0-0" } });
        if (res.ok || res.status === 206) {
          const ct = (res.headers.get("content-type") || "").toLowerCase();
          if (ct.startsWith("audio/")) return true;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, delayMs));
    }
    return false;
  };

  const startNarration = async (
    jobId: string,
    fileKey: string,
    text: string,
    instructions: string,
    voice: string,
    original_file_name?: string,
    languageCode?: string,
  ) => {
    try {
      setError(null);
      setIsRunning(true);
      setAudioUrl(null);
      setAudioReady(false);
      const res = await fetch(`api/narrate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId, 
          summaryText: text, 
          instructions, 
          voice,
          original_file_name: original_file_name,
          languageCode: languageCode || "en",
          userId: user?.sub,
        }),
      });
      if (!res.ok) throw new Error("Could not enqueue narration");

      const responseData = await res.json();
      const narration_job_id = responseData.jobId;

      let finalUrl: string | null = null;
      for (;;) {
        await new Promise((r) => setTimeout(r, 5000));
        const s = await fetch(`api/jobs/${narration_job_id}`).then((r) => r.json());
        if (s?.status === "error") throw new Error(s?.error || "Failed generating narration");

        const isNarration =
          s?.type === "narration" ||
          typeof s?.audioUrl === "string" ||
          (typeof s?.outputKey === "string" && /\.mp3$/i.test(s.outputKey)) ||
          (typeof s?.downloadUrl === "string" && /\.mp3(\?|$)/i.test(s.downloadUrl));

        if (s?.status !== "done" || !isNarration) continue;

        let candidate: string | null =
          (typeof s?.audioUrl === "string" && s.audioUrl) ||
          (typeof s?.downloadUrl === "string" && s.downloadUrl) ||
          (typeof s?.outputKey === "string"
            ? `http://localhost:8000/api/file?key=${encodeURIComponent(s.outputKey)}`
            : null);

        if (candidate && candidate.includes("s3.amazonaws.com")) {
          try {
            const urlObj = new URL(candidate);
            const pathKey = urlObj.pathname.replace(/^\//, ""); 
            candidate = `/api/file?key=${encodeURIComponent(pathKey)}`;
          } catch {
          }
        }

        if (!candidate) continue;

        if (await waitUntilAudio(candidate)) {
          finalUrl = candidate;
          break;
        }
      }

      setAudioUrl(finalUrl);
      setAudioReady(false);
    } catch (e: any) {
      setError(e?.message || "Unknown error");
    } finally {
      setIsRunning(false);
    }
  };

  const reset = () => {
    setIsRunning(false);
    setError(null);
    setAudioUrl(null);
    setAudioReady(false);
  };

  return {
    isRunning,
    error,
    audioUrl,
    audioReady,
    setAudioReady,
    startNarration,
    reset,
  };
}

