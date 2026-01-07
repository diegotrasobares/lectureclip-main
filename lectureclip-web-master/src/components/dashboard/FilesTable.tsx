"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Flag from "react-world-flags";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileRecord } from "@/hooks/useUserFiles";
import { useDeleteFile } from "@/hooks/useDeleteFile";
import Link from "next/link";
import { MoreHorizontal, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import "flag-icons/css/flag-icons.min.css";

const ITEMS_PER_PAGE = 10;

interface FilesTableProps {
  files: FileRecord[];
  onFilesDeleted?: () => void;
}

export function FilesTable({ files, onFilesDeleted }: FilesTableProps) {
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const { deleteMultipleFiles, deleting } = useDeleteFile();
  // Mapping of langauge to display the flags
  const languageMap: Record<string, string> = {
    en: "GB",
    es: "ES",
    fr: "FR",
    de: "DE",
    it: "IT",
    pt: "PT",
    zh: "CN",
    ja: "JP",
    ru: "RU",
  };

  // Helper function to check expiration status (24 hours, at the moment!)
  const getExpirationStatus = (createdAt: string): { isExpired: boolean; hoursLeft: number } => {
    const createdDate = new Date(createdAt);
    const now = new Date();
    const diffMs = now.getTime() - createdDate.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    const hoursLeft = Math.max(0, 24 - diffHours);

    return {
      isExpired: diffHours >= 24,
      hoursLeft: Math.round(hoursLeft),
    };
  };

  const statusConfig: Record<
    string,
    { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
  > = {
    queued: { label: "Queued", variant: "secondary" },
    processing: { label: "Processing...", variant: "default" },
    done: { label: "Completed", variant: "default" },
    error: { label: "Error", variant: "destructive" },
    expired: { label: "Expired", variant: "destructive" },
  };

  // Mapping of file types to labels and colors
  const fileTypeConfig: Record<string, { label: string; color: string }> = {
    pdf: { label: "PDF", color: "bg-red-100 text-red-800" },
    txt: { label: "Text", color: "bg-blue-100 text-blue-800" },
    docx: { label: "Word", color: "bg-indigo-100 text-indigo-800" },
    plain: { label: "Text", color: "bg-blue-100 text-blue-800" },
    mp3: { label: "Audio", color: "bg-purple-100 text-purple-800" },
    wav: { label: "Audio", color: "bg-purple-100 text-purple-800" },
    ogg: { label: "Audio", color: "bg-purple-100 text-purple-800" },
    mp4: { label: "Video", color: "bg-green-100 text-green-800" },
    mkv: { label: "Video", color: "bg-green-100 text-green-800" },
    mov: { label: "Video", color: "bg-green-100 text-green-800" },
  };

  if (files.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">You haven't processed any files yet</p>
      </div>
    );
  }

  // Helper function to get the correct job ID (as narrations mainly use the source_job entry)
  const getJobIdForLink = (file: FileRecord): string => {
    return file.source_type === "narration" && file.source_job ? file.source_job : file.job_id;
  };

  const handleSelectAll = () => {
    if (selectedFiles.size === files.length) {
      setSelectedFiles(new Set());
    } else {
      setSelectedFiles(new Set(files.map((f) => f.id)));
    }
  };

  const handleSelectFile = (fileId: string) => {
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(fileId)) {
      newSelected.delete(fileId);
    } else {
      newSelected.add(fileId);
    }
    setSelectedFiles(newSelected);
  };

  const handleDeleteSelected = async () => {
    if (!confirm(`Delete ${selectedFiles.size} file(s)? This cannot be undone.`)) {
      return;
    }

    const fileIds = Array.from(selectedFiles);
    const s3InputKeys: Record<string, string> = {};
    const s3OutputKeys: Record<string, string> = {};

    files.forEach((file) => {
      if (selectedFiles.has(file.id)) {
        console.log("File selected for deletion:", file);
        if (file.s3_input_key) {
          s3InputKeys[file.id] = file.s3_input_key;
        }
        if (file.s3_output_key) {
          s3OutputKeys[file.id] = file.s3_output_key;
        }
      }
    });

    const result = await deleteMultipleFiles(fileIds, s3InputKeys, s3OutputKeys);

    if (result.success) {
      setSelectedFiles(new Set());
      setCurrentPage(1);
      onFilesDeleted?.();
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(files.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedFiles = files.slice(startIndex, endIndex);

  return (
    <div>
      {selectedFiles.size > 0 && (
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-blue-50 p-4">
          <span className="text-sm font-medium text-blue-900">
            {selectedFiles.size} file(s) selected
          </span>
          <Button
            onClick={handleDeleteSelected}
            disabled={deleting}
            variant="destructive"
            size="sm"
            className="ml-auto"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            {deleting ? "Deleting..." : "Delete Selected"}
          </Button>
        </div>
      )}
      <div className="rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead className="w-12 text-center font-semibold">
                <input
                  type="checkbox"
                  checked={selectedFiles.size === files.length && files.length > 0}
                  onChange={handleSelectAll}
                  className="rounded"
                  aria-label="Select all files"
                />
              </TableHead>
              <TableHead className="font-semibold">File</TableHead>
              <TableHead className="font-semibold">Type</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold">Title</TableHead>
              <TableHead className="font-semibold">Language</TableHead>
              <TableHead className="font-semibold">Summary</TableHead>
              <TableHead className="font-semibold">Date</TableHead>
              <TableHead className="text-right font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedFiles.map((file) => {
              const expiration = getExpirationStatus(file.created_at);
              const displayStatus = expiration.isExpired ? "expired" : file.status;
              const isExpiringSoon =
                !expiration.isExpired && expiration.hoursLeft <= 6 && expiration.hoursLeft > 0;

              return (
                <TableRow
                  key={file.id}
                  className={`transition-colors ${
                    expiration.isExpired
                      ? "cursor-not-allowed opacity-50 hover:bg-transparent"
                      : "hover:bg-muted/50"
                  }`}
                >
                  <TableCell className="text-center">
                    <input
                      type="checkbox"
                      checked={selectedFiles.has(file.id)}
                      onChange={() => handleSelectFile(file.id)}
                      disabled={expiration.isExpired}
                      className="rounded"
                      aria-label={`Select ${file.original_file_name}`}
                    />
                  </TableCell>
                  <TableCell className="max-w-xs truncate font-medium">
                    {expiration.isExpired ? (
                      <span className="text-muted-foreground cursor-not-allowed">
                        {file.original_file_name}
                      </span>
                    ) : (
                      <a href={`/ai-summarizer?jobId=${getJobIdForLink(file)}`}>
                        {file.original_file_name}
                      </a>
                    )}
                  </TableCell>

                  <TableCell>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        fileTypeConfig[file.file_type]?.color || "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {fileTypeConfig[file.file_type]?.label || file.file_type.toUpperCase()}
                    </span>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusConfig[displayStatus]?.variant || "default"}>
                        {statusConfig[displayStatus]?.label || displayStatus}
                      </Badge>
                      {isExpiringSoon && (
                        <span className="rounded bg-orange-100 px-2 py-1 text-xs font-semibold text-orange-600">
                          ⏰ {expiration.hoursLeft}h
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="max-w-xs truncate">
                    {file.title && file.status === "done" ? (
                      <span className="text-sm">{file.title}</span>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>

                  <TableCell>
                    {file.detected_language ? (
                      <span className="flex flex-col items-center text-sm font-medium">
                        <Flag
                          code={languageMap[file.detected_language]}
                          style={{ width: "3.5em", height: "3em", marginRight: "0.25em" }}
                        />
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>

                  <TableCell className="max-w-xs">
                    {file.summary_preview ? (
                      <span className="text-muted-foreground block truncate text-sm">
                        {file.summary_preview}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>

                  <TableCell className="text-sm whitespace-nowrap">
                    {format(new Date(file.created_at), "d MMM yyyy", { locale: enUS })}
                  </TableCell>

                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {expiration.isExpired ? (
                          <DropdownMenuItem disabled className="text-destructive">
                            🕐 File has expired (24h)
                          </DropdownMenuItem>
                        ) : file.status === "done" ? (
                          <>
                            <DropdownMenuItem asChild>
                              <Link href={`/ai-summarizer?jobId=${getJobIdForLink(file)}`}>
                                View Full Summary
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href={`/ai-summarizer?jobId=${getJobIdForLink(file)}`}>
                                Generate narration
                              </Link>
                            </DropdownMenuItem>
                          </>
                        ) : file.status === "error" ? (
                          <DropdownMenuItem disabled className="text-destructive">
                            {file.error_message || "Processing error"}
                          </DropdownMenuItem>
                        ) : file.status === "processing" ? (
                          <DropdownMenuItem disabled>⏳ Processing...</DropdownMenuItem>
                        ) : file.status === "queued" ? (
                          <DropdownMenuItem disabled>📋 Queued...</DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t pt-4">
          <span className="text-muted-foreground text-sm">
            Page {currentPage} of {totalPages} ({files.length} total files)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
