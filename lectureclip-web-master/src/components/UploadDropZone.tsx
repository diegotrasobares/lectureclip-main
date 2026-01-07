"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { UploadCloud, AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useUploadFile } from "@/hooks/useUploadFile";

//It can actually support all existing languages, but for simplicity, I limit to these
const LANGUAGE_OPTIONS = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "ja", label: "日本語" },
  { code: "zh", label: "中文" },
];

const SUPPORTED_MIME_TYPES = [
  "text/plain", // txt
  "application/pdf", // pdf
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // docx
  "application/msword", // docx old format
  "audio/mpeg", // mp3
  "audio/mp3",
  "audio/wav", // wav
  "audio/x-wav",
  "video/mp4", // mp4
];

function isFileTypeSupported(mimeType: string): boolean {
  return SUPPORTED_MIME_TYPES.includes(mimeType);
}

export default function UploadDropZone() {
  const [fileName, setFileName] = useState<string>("");
  const [languageCode, setLanguageCode] = useState<string>("en");
  const [isDragging, setIsDragging] = useState(false);
  const { uploading, progress, error, uploadFile, reset } = useUploadFile();
  const router = useRouter();

  async function handleFile(file: File, fileTypeOverride?: string) {
    setFileName(file.name);

    try {
      const jobId = await uploadFile(file, fileTypeOverride, languageCode);
      router.push(`/loading?jobId=${jobId}`);
    } catch (err: any) {
      console.error("Upload/create job failed", err);
      try {
        alert("Upload failed: " + (err?.message ?? String(err)));
      } catch {}
      reset();
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const extension = file.type;
    if (!isFileTypeSupported(extension)) {
      alert(
        `File type not supported. Detected: ${extension || "unknown"}\nSupported: PDF, DOCX, TXT, MP3, WAV, MP4`
      );
      return;
    }

    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) {
      alert("File must be smaller than 500MB");
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "unknown";
    handleFile(file, ext);
  }

  function handleDragOver(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    const extension = file.type;
    if (!isFileTypeSupported(extension)) {
      alert(
        `File type not supported. Detected: ${extension || "unknown"}\nSupported: PDF, DOCX, TXT, MP3, WAV, MP4`
      );
      return;
    }

    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) {
      alert("File must be smaller than 500MB");
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "unknown";
    handleFile(file, ext);
  }

  return (
    <Card className="flex w-full max-w-md flex-col items-center gap-6 p-8 shadow-xl">
      {!uploading && (
        <>
          <div className="w-full">
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Output Language
            </label>
            <select
              value={languageCode}
              onChange={(e) => setLanguageCode(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
          <label
            htmlFor="file-upload"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 transition ${
              isDragging
                ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-950"
                : "border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-900"
            }`}
          >
            <UploadCloud className="mb-3 h-12 w-12 text-slate-400" />
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Drag your file here
            </span>
            <span className="text-sm text-slate-400 dark:text-slate-500">or click to select</span>
            <input id="file-upload" type="file" className="hidden" onChange={handleChange} />
          </label>
        </>
      )}

      {uploading && (
        <div className="w-full space-y-4">
          <p className="text-center text-slate-600 dark:text-slate-300">🆙 Uploading file...</p>
          <Progress value={progress} />
        </div>
      )}

      {error && (
        <div className="flex w-full flex-col items-center gap-4 text-center">
          <AlertTriangle className="h-12 w-12 text-red-500" />
          <p className="font-medium text-red-700 dark:text-red-400">Error uploading file</p>
          <p className="text-sm text-red-600 dark:text-red-300">{error}</p>
          <Button
            variant="outline"
            onClick={() => {
              reset();
            }}
          >
            Try again
          </Button>
        </div>
      )}
    </Card>
  );
}
