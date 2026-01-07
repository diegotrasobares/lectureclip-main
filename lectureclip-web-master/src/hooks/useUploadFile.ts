import { useState } from "react";
import { SignedUrlType } from "@/types/dropZone";
import { useAuth } from "./useAuth";
import { getOrCreateUserId } from "@/lib/getUserId";

export function useUploadFile() {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  
  const uploadFile = async (file: File, fileTypeOverride?: string, languageCode: string = "es"): Promise<string> => {
    setUploading(true);
    setProgress(0);
    setError(null);

    try {
      const fileToUpload = file;
      let response: SignedUrlType = { uploadUrl: "", fileKey: "" };
    
      try {
        const res = await fetch("/api/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentType: fileToUpload.type, fileName: fileToUpload.name }),
        });
        if (!res.ok) throw new Error(`upload-url returned ${res.status}`);
        const data = await res.json();
        response.uploadUrl = data.uploadUrl;
        response.fileKey = data.fileKey;
        console.log("The upload URL is:", response.uploadUrl, "and file key generated after upload url is:", response.fileKey);  
      } catch (err) {
        console.error("Failed to get upload url", err);
        throw err;
      }
      //Using xhr here to be able to track progress
      await new Promise<void>((resolve, reject) => {
        if (!response.uploadUrl) return reject(new Error("No uploadUrl"));
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", response.uploadUrl, true);
        xhr.setRequestHeader("Content-Type", fileToUpload.type);
        xhr.timeout = 120000;
    
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100);
            setProgress(percent);
          }
        };
    
        xhr.onload = () => {
          if (xhr.status === 200 || xhr.status === 204) return resolve();
          console.error("Upload failed status", xhr.status, xhr.statusText);
          reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
        };
    
        xhr.onerror = () => {
          console.error("XHR network error during upload");
          reject(new Error("Network error during upload"));
        };
    
        xhr.ontimeout = () => {
          console.error("XHR upload timeout");
          reject(new Error("Upload timeout"));
        };
        console.log("File to upload just before uploading is:", fileToUpload);
        try {
          xhr.send(fileToUpload);
        } catch (err) {
          console.error("XHR send failed", err);
          reject(err);
        }
      });
    
      try {
        const userId = await getOrCreateUserId(user?.sub);
        console.log("Using userId:", userId);
        const res = await fetch("/api/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileKey: response.fileKey,
            fileType: fileTypeOverride || file.name.split(".").pop()?.toLowerCase(),
            original_file_name: file.name,
            languageCode: languageCode,
            userId: userId,
          }),
          credentials: "include",  
        });
        if (!res.ok) throw new Error(`jobs endpoint returned ${res.status}`);
        const json = await res.json();
        setUploading(false);
        return json.jobId;
      } catch (err) {
        console.error("Failed to create job", err);
        throw err;
      }
    } catch (err: any) {
      setError(err?.message || "Unknown error");
      setUploading(false);
      setProgress(0);
      throw err;
    }
  };

  const reset = () => {
    setUploading(false);
    setProgress(0);
    setError(null);
  };
  
  return { uploading, progress, error, uploadFile, reset };
}