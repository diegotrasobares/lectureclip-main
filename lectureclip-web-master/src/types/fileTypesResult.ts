import { z } from "zod";

export interface TimestampSummary {
  timestamp: string;
  summary: string;
  emoji?: string;
}

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface SummaryItem {
  headline: string;
  paragraph: string;
}

export interface BaseJobResult {
  job_id: string;
  status: string;
  outputKey: string;
  downloadUrl: string;
  file_type: string;
  fileName: string;
}

export const BulletPoint = z.object({
  emoji: z.string(),
  text: z.string(),
  reference: z.string(),
});

export const TextJobResult = z.object({
  main_title: z.string(),
  summary: z.array(
    z.object({
      paragraph_title: z.string(),
      paragraph_text: z.string(),
    })
  ),
  original_file_name: z.string().optional(),
  key_points: z.array(BulletPoint),
  file_type: z.string(),
  text_language: z.string(),
  file_key: z.string(),
  original_text: z.string(),
  error: z.boolean().optional(),
  message: z.string().optional(),
  original_file_download_url: z.string().optional(),
  file_extension: z.string().optional(),
});

export type TextJobResult = z.infer<typeof TextJobResult>;
export type BulletPoint = z.infer<typeof BulletPoint>;
export interface AudioJobResult extends BaseJobResult {
  main_title: string;
  summary: SummaryItem[];
  summaryText?: string;
  transcript: TranscriptSegment[];
  timestamp_summary: TimestampSummary[];
  original_file: string;
  file_type: string;
  audio_language: string;
  audioUrl?: string;
}

export interface VideoJobResult extends BaseJobResult {
  main_title: string;
  summary: SummaryItem[];
  summaryText?: string;
  transcript: TranscriptSegment[];
  timestamp_summary: TimestampSummary[];
  original_file: string;
  file_type: string;
  video_language: string;
  videoUrl?: string;
}

export interface NarrationJobResult extends BaseJobResult {
  narrationUrl: string;
}
