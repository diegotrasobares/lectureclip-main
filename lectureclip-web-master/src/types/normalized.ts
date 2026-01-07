export type NormalizedType = "text" | "audio" | "video";

export type Section = { title: string; html: string };
export type KeyPoint = { emoji?: string; text: string; reference?: string };
export type TimePoint = { timestamp: string; summary: string; emoji?: string };
export type TranscriptSeg = { start: number; end?: number; text: string };
export type Flashcard = { question: string; answer: string };
export type Quiz = { question: string; options: string[]; correct: number };

export interface NormalizedResult {
  jobId: string;
  type: NormalizedType;
  mainTitle: string;
  language: string;
  fileKey?: string;
  originalFileName?: string;

  sections: Section[]; 
  keyPoints?: KeyPoint[];
  flashcards?: Flashcard[];
  quizzes?: Quiz[];

  transcript?: TranscriptSeg[];
  timeline?: TimePoint[];

  original: {
    fileType: "txt" | "pdf" | "docx" | "mp3" | "wav" | "ogg" | "mp4" | "mkv";
    s3Key?: string; 
    presignedUrl?: string; 
    originalText?: string;
  };
}
