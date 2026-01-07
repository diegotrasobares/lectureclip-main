"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import QuizQuestion from "./QuizQuestion";
import { ChevronLeft, ChevronRight, RotateCcw, RotateCw } from "lucide-react";
import { useQuizzesRefresh } from "@/hooks/useQuizzesRefresh";
import type { QuizTabProps } from "@/types/quizTypes";

export default function QuizTab({ quizzes: initial, jobId }: QuizTabProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [quizzes, setQuizzes] = useState(initial);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(quizzes.length).fill(null));
  const [quizCompleted, setQuizCompleted] = useState(false);
  const { refresh, loading } = useQuizzesRefresh();

  const currentQuiz = quizzes[currentIndex];
  const progress = ((currentIndex + 1) / quizzes.length) * 100;

  let score = 0;
  for (let idx = 0; idx < answers.length; idx++) {
    if (answers[idx] === quizzes[idx].correct) {
      score += 1;
    }
  }

  const handleAnswer = (selectedIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = selectedIndex;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentIndex < quizzes.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setQuizCompleted(true);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleReset = () => {
    setCurrentIndex(0);
    setAnswers(Array(quizzes.length).fill(null));
    setQuizCompleted(false);
  };

  const hasAnswered = answers[currentIndex] !== null;
  const percentage = Math.round((score / quizzes.length) * 100);

  if (quizzes.length === 0) {
    return (
      <div className="text-muted-foreground flex h-96 items-center justify-center">
        <p>No quizzes available for this content.</p>
      </div>
    );
  }

  if (quizCompleted) {
    return (
      <div className="space-y-6">
        <div className="space-y-4 text-center">
          <h2 className="text-3xl font-bold">Quiz Complete!</h2>
          <div className="space-y-2">
            <p className="text-primary text-5xl font-bold">
              {score}/{quizzes.length}
            </p>
            <p className="text-muted-foreground text-xl">{percentage}%</p>
          </div>
        </div>

        <div className="space-y-2 rounded-lg border p-4">
          {percentage >= 80 && (
            <>
              <p className="text-success font-semibold">Excellent work! 🎉</p>
              <p className="text-muted-foreground text-sm">
                You have a strong understanding of the material.
              </p>
            </>
          )}
          {percentage >= 60 && percentage < 80 && (
            <>
              <p className="text-primary font-semibold">Good job! ✓</p>
              <p className="text-muted-foreground text-sm">
                You understand most of the material. Review the missed questions.
              </p>
            </>
          )}
          {percentage < 60 && (
            <>
              <p className="font-semibold">Keep learning! 📚</p>
              <p className="text-muted-foreground text-sm">
                Review the content and try again to improve your score.
              </p>
            </>
          )}
        </div>

        <div className="flex gap-2">
          <Button onClick={handleReset} variant="outline" className="flex-1">
            <RotateCcw className="mr-2 h-4 w-4" />
            Retake Quiz
          </Button>
          {jobId && (
            <Button
              onClick={async () => {
                const newQuizzes = await refresh(jobId);
                if (newQuizzes.length > 0) {
                  setQuizzes(newQuizzes);
                  setAnswers(Array(newQuizzes.length).fill(null));
                  setQuizCompleted(false);
                  setCurrentIndex(0);
                }
              }}
              variant="outline"
              className="flex-1"
              disabled={loading}
            >
              <RotateCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              New Questions
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="text-muted-foreground flex justify-between text-sm">
          <span>
            Question {currentIndex + 1} of {quizzes.length}
          </span>
          <span>{score} correct</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Question Card */}
      <div className="bg-card rounded-lg border p-6">
        <QuizQuestion
          question={currentQuiz.question}
          options={currentQuiz.options}
          correct={currentQuiz.correct}
          onNext={handleNext}
          canNext={currentIndex === quizzes.length - 1}
          onAnswer={handleAnswer}
          answered={hasAnswered}
          selected={answers[currentIndex]}
        />
      </div>

      {hasAnswered && (
        <div className="flex gap-2">
          <Button
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            variant="outline"
            className="flex-1"
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>
          {currentIndex < quizzes.length - 1 && (
            <Button onClick={handleNext} className="flex-1">
              Next
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        {quizzes.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            disabled={answers[idx] === null}
            className={`h-8 w-8 rounded-full text-sm font-semibold transition-all ${
              idx === currentIndex
                ? "bg-primary text-primary-foreground ring-primary ring-2 ring-offset-2"
                : answers[idx] === null
                  ? "bg-secondary/30 text-muted-foreground cursor-not-allowed"
                  : "bg-secondary text-secondary-foreground hover:bg-primary/80"
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
export { QuizTab };
