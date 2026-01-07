"use client";

import { useState, useEffect } from "react";

interface FlashCardProps {
  question: string;
  answer: string;
  cardIndex: number;
}

export default function FlashCard({ question, answer, cardIndex }: FlashCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  //Just for the animation
  useEffect(() => {
    setIsFlipped(false);
  }, [cardIndex]);

  return (
    <div
      className="perspective relative h-80 w-full cursor-pointer"
      onClick={() => setIsFlipped(!isFlipped)}
      style={{
        perspective: "1000px",
      }}
    >
      <div
        className="relative h-full w-full transition-transform duration-500"
        style={{
          transformStyle: "preserve-3d",
          transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
        }}
      >
        {/* Front view of the card*/}
        <div
          className="from-primary/10 to-primary/5 border-primary/20 absolute flex h-full w-full items-center justify-center rounded-lg border-2 bg-gradient-to-br p-6 text-center"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transformStyle: "preserve-3d",
          }}
        >
          <div>
            <p className="text-muted-foreground mb-2 text-sm">Question</p>
            <p className="text-foreground text-2xl font-bold">{question}</p>
          </div>
        </div>

        {/* Back view of the card */}
        <div
          className="from-success/10 to-success/5 border-success/20 absolute flex h-full w-full items-center justify-center rounded-lg border-2 bg-gradient-to-br p-6 text-center"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transformStyle: "preserve-3d",
            transform: "rotateY(180deg)",
          }}
        >
          <div>
            <p className="text-muted-foreground mb-2 text-sm">Answer</p>
            <p className="text-foreground text-xl font-semibold">{answer}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
