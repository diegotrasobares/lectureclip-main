import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./useAuth";

interface DeleteFileResult {
  success: boolean;
  message: string;
}

export function useDeleteFile() {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const deleteFile = async (fileId: string, s3InputKey?: string, s3OutputKey?: string): Promise<DeleteFileResult> => {
    setDeleting(true);
    setError(null);
    console.log("Deleting file:", fileId, s3InputKey, s3OutputKey);
    try {
      const { error: dbError, data } = await supabase
        .from("files")
        .delete()
        .eq("id", fileId)
        .select();

      console.log("Single delete response:", { data, dbError });

      if (dbError) {
        throw new Error(`Database error: ${dbError.message}`);
      }

      const s3DeletionPromises = [];
      
      if (s3InputKey) {
        s3DeletionPromises.push(
          fetch(`/api/file?key=${encodeURIComponent(s3InputKey)}`, {
            method: "DELETE",
          }).catch((err) => {
            console.warn(`Failed to delete S3 input file: ${s3InputKey}`, err);
          })
        );
      }

      if (s3OutputKey) {
        s3DeletionPromises.push(
          fetch(`/api/file?key=${encodeURIComponent(s3OutputKey)}`, {
            method: "DELETE",
          }).catch((err) => {
            console.warn(`Failed to delete S3 output file: ${s3OutputKey}`, err);
          })
        );
      }

      if (s3DeletionPromises.length > 0) {
        await Promise.allSettled(s3DeletionPromises);
      }

      setDeleting(false);
      return {
        success: true,
        message: "File deleted successfully",
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      setDeleting(false);
      return {
        success: false,
        message,
      };
    }
  };

  const deleteMultipleFiles = async (
    fileIds: string[],
    s3InputKeys?: Record<string, string>,
    s3OutputKeys?: Record<string, string>
  ): Promise<DeleteFileResult> => {
    setDeleting(true);
    setError(null);
    console.log("Deleting multiple files:", fileIds, s3InputKeys, s3OutputKeys);
    try {
      console.log("User ID:", user?.sub);
      
      const { data, error: dbError } = await supabase
        .from("files")
        .delete()
        .in("id", fileIds)
        .select();

      console.log("Batch delete response:", { data, dbError, deletedCount: data?.length });

      if (dbError) {
        throw new Error(`Database error: ${dbError.message}`);
      }

      const s3Deletions: Promise<any>[] = [];
      
      if (s3InputKeys) {
        Object.values(s3InputKeys).forEach((key) => {
          s3Deletions.push(
            fetch(`/api/file?key=${encodeURIComponent(key)}`, {
              method: "DELETE",
            }).catch((err) => {
              console.warn(`Failed to delete S3 input file: ${key}`, err);
            })
          );
        });
      }

      if (s3OutputKeys) {
        Object.values(s3OutputKeys).forEach((key) => {
          s3Deletions.push(
            fetch(`/api/file?key=${encodeURIComponent(key)}`, {
              method: "DELETE",
            }).catch((err) => {
              console.warn(`Failed to delete S3 output file: ${key}`, err);
            })
          );
        });
      }

      if (s3Deletions.length > 0) {
        await Promise.allSettled(s3Deletions);
      }

      setDeleting(false);
      return {
        success: true,
        message: `${fileIds.length} file(s) deleted successfully`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      setDeleting(false);
      return {
        success: false,
        message,
      };
    }
  };

  return {
    deleteFile,
    deleteMultipleFiles,
    deleting,
    error,
  };
}
