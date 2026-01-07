"use client";

import { Card } from "@/components/ui/card";
import { Zap, BookOpen, Rocket, Podcast, PiggyBank } from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Instant Summaries",
    description: "Turn your videos into text summaries in seconds",
  },
  {
    icon: BookOpen,
    title: "Increase Productivity",
    description: "Condense information and focus on what matters most",
  },
  {
    icon: Podcast,
    title: "Study Podcasts",
    description: "Listen to your lessons anytime, anywhere",
  },
  {
    icon: PiggyBank,
    title: "100% Free",
    description: "No credit card required",
  },
];

export default function FeaturesCarousel() {
  return (
    <>
      <style>{`
        @keyframes scroll-left {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        
        .carousel-track {
          animation: scroll-left 12s linear infinite;
        }
        
        .carousel-track:hover {
          animation-play-state: paused;
        }
        
        .carousel-container {
          mask-image: linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%);
          -webkit-mask-image: linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%);
        }
      `}</style>

      <div className="carousel-container w-full overflow-hidden">
        <div className="carousel-track flex gap-8">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div key={`original-${idx}`} className="flex-shrink-0">
                <Card className="flex h-40 w-64 flex-col items-start gap-3 p-5 shadow-md transition-shadow hover:shadow-lg">
                  <Icon className="text-primary h-6 w-6 flex-shrink-0" />
                  <div className="flex flex-1 flex-col gap-1">
                    <h3 className="line-clamp-1 text-base font-semibold">{feature.title}</h3>
                    <p className="text-muted-foreground line-clamp-2 text-xs">
                      {feature.description}
                    </p>
                  </div>
                </Card>
              </div>
            );
          })}

          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div key={`duplicate-${idx}`} className="flex-shrink-0">
                <Card className="flex h-40 w-64 flex-col items-start gap-3 p-5 shadow-md transition-shadow hover:shadow-lg">
                  <Icon className="text-primary h-6 w-6 flex-shrink-0" />
                  <div className="flex flex-1 flex-col gap-1">
                    <h3 className="line-clamp-1 text-base font-semibold">{feature.title}</h3>
                    <p className="text-muted-foreground line-clamp-2 text-xs">
                      {feature.description}
                    </p>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
