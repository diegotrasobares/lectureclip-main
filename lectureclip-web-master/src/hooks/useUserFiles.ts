'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export interface FileRecord {
  id: string;
  user_id: string;
  job_id: string;
  original_file_name: string;
  file_type: string;
  status: 'queued' | 'processing' | 'done' | 'error';
  title?: string;
  summary_preview?: string;
  detected_language?: string;
  s3_input_key?: string;
  s3_output_key?: string;
  s3_key?: string;
  error_message?: string;
  created_at: string;
  updated_at: string;
  source_type: string;
  source_job?: string;
}

interface UseUserFilesReturn {
  files: FileRecord[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useUserFiles(auth0_id: string | undefined): UseUserFilesReturn {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFiles = async () => {
    if (!auth0_id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: supabaseError } = await supabase
        .from('files')
        .select('*')
        .eq('user_id', auth0_id)
        .order('created_at', { ascending: false });
      
      if (supabaseError) {
        throw new Error(supabaseError.message);
      }

      setFiles(data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido';
      setError(errorMessage);
      console.error('Error fetching files:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [auth0_id]);

  return { files, loading, error, refetch: fetchFiles };
}
