import { z } from "zod";
export const JobResultSchema = z.object({
  jobId: z.string(),
  status: z.enum(["pending", "done", "error"]),
  outputKey: z.string().optional(),
  downloadUrl: z.string(),
  fileType: z.string(),
  fileName: z.string(),
  audioUrl: z.string().optional(),
  error: z.string().optional(),
  file_key: z.string(),
});

export type JobResult = z.infer<typeof JobResultSchema>;
