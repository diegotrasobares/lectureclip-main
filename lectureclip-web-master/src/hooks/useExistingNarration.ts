import { useEffect, useState } from "react";

export function useExistingNarration(jobId: string | null) {
  const [narrationUrl, setNarrationUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!jobId) {
      setNarrationUrl(null);
      return;
    }

    const fetchNarration = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/narrations/existing?jobId=${encodeURIComponent(jobId)}`);

        if (!res.ok) {
          setNarrationUrl(null);
          return;
        }

        const data = await res.json();
        let url = data.narrationUrl || null;
        
        if (url && url.includes("s3.amazonaws.com")) {
          try {
            const urlObj = new URL(url);
            const pathKey = urlObj.pathname.replace(/^\//, ""); 
            url = `/api/file?key=${encodeURIComponent(pathKey)}`;
          } catch {
            console.error("Failed to parse S3 URL:", url);
            
          }
        }
        
        setNarrationUrl(url);
      } catch (e) {
        console.error("Error fetching narration:", e);
        setNarrationUrl(null);
      } finally {
        setLoading(false);
      }
    };

    fetchNarration();
  }, [jobId]);

  return { narrationUrl, loading };
}
