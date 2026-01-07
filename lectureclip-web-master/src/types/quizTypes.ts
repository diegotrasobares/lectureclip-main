
interface Quiz {
  question: string;
  options: string[];
  correct: number;
}

interface QuizTabProps {
  quizzes: Quiz[];
  jobId?: string;
}
export type { Quiz, QuizTabProps };