"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle } from "lucide-react";

interface QuizQuestionProps {
  question: string;
  options: string[];
  correct: number;
  onNext: () => void;
  canNext: boolean;
  onAnswer: (selectedIndex: number) => void;
  answered: boolean;
  selected: number | null;
}

export default function QuizQuestion({
  question,
  options,
  correct,
  onNext,
  canNext,
  onAnswer,
  answered,
  selected,
}: QuizQuestionProps) {
  const handleSelectOption = (index: number) => {
    if (!answered) {
      onAnswer(index);
    }
  };

  const isCorrect = selected === correct;

  const getOptionClass = (index: number) => {
    let baseClass =
      "relative w-full p-4 text-left rounded-lg border-2 transition-all cursor-pointer ";

    if (!answered) {
      return baseClass + "border-secondary bg-secondary/30 hover:border-primary/50";
    }

    if (index === correct) {
      return baseClass + "border-success bg-success/10 border-success";
    }

    if (index === selected && !isCorrect) {
      return baseClass + "border-destructive bg-destructive/10 border-destructive";
    }

    return baseClass + "border-secondary/50 bg-secondary/10 opacity-50";
  };

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <p className="text-foreground text-lg font-semibold">{question}</p>
      </div>

      <div className="space-y-3">
        {options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleSelectOption(index)}
            disabled={answered}
            className={getOptionClass(index)}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-current font-semibold">
                {String.fromCharCode(65 + index)}
              </div>
              <span className="flex-1">{option}</span>
              {answered && index === correct && <CheckCircle className="text-success h-6 w-6" />}
              {answered && index === selected && !isCorrect && (
                <XCircle className="text-destructive h-6 w-6" />
              )}
            </div>
          </button>
        ))}
      </div>

      {answered && (
        <div
          className={`rounded-lg p-4 text-sm ${
            isCorrect
              ? "border-success/30 bg-success/10 text-success border"
              : "border-destructive/30 bg-destructive/10 text-destructive border"
          }`}
        >
          {isCorrect
            ? "✅ Correct!"
            : "❌ Incorrect. The correct answer is " + String.fromCharCode(65 + correct)}
        </div>
      )}

      {answered && (
        <Button onClick={onNext} disabled={!canNext} className="w-full">
          {canNext ? "Next Question" : "Quiz Complete"}
        </Button>
      )}
    </div>
  );
}
