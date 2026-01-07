"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import FlashCard from "./FlashCard";
import { useFlashcardsRefresh } from "@/hooks/useFlashcardsRefresh";

interface FlashCardsTabProps {
  flashcards: Array<{ question: string; answer: string }>;
  jobId?: string;
}

export default function FlashCardsTab({ flashcards: initial, jobId }: FlashCardsTabProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flashcards, setFlashcards] = useState(initial);
  const { refresh, loading } = useFlashcardsRefresh();

  if (!flashcards || flashcards.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">No flashcards available</p>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];
  const progress = ((currentIndex + 1) / flashcards.length) * 100;

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < flashcards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleRefresh = async () => {
    if (!jobId) return;
    const newFlashcards = await refresh(jobId);
    if (newFlashcards.length > 0) {
      setFlashcards(newFlashcards);
      setCurrentIndex(0);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8 py-6">
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-900 dark:bg-blue-950">
        <p className="text-xs text-blue-800 dark:text-blue-200">
          <strong>ℹ️ Educational Tool:</strong> Flashcards are AI-generated study aids. Verify
          accuracy with your course materials.
        </p>
      </div>

      <div className="space-y-2">
        <div className="text-muted-foreground flex items-center justify-between text-sm">
          <span>
            Card {currentIndex + 1} of {flashcards.length}
          </span>
          {jobId && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
              className="h-8 gap-2"
            >
              <RotateCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          )}
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="bg-secondary h-2 w-full overflow-hidden rounded-full">
          <div
            className="bg-primary h-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <FlashCard
        question={currentCard.question}
        answer={currentCard.answer}
        cardIndex={currentIndex}
      />

      <div className="flex items-center justify-between gap-4">
        <Button
          variant="outline"
          size="lg"
          onClick={handlePrevious}
          disabled={currentIndex === 0}
          className="gap-2"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Button>

        <div className="flex gap-2">
          {flashcards.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`h-2 w-2 rounded-full transition-all ${
                idx === currentIndex ? "bg-primary w-6" : "bg-secondary hover:bg-muted-foreground"
              }`}
              aria-label={`Go to card ${idx + 1}`}
            />
          ))}
        </div>

        <Button
          variant="outline"
          size="lg"
          onClick={handleNext}
          disabled={currentIndex === flashcards.length - 1}
          className="gap-2"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="text-muted-foreground text-center text-sm">
        Click the card to flip and reveal the answer
      </div>
    </div>
  );
}
