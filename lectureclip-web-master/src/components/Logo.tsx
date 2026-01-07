"use client";

import { useTheme } from "@/context/ThemeContext";
import { useEffect, useState } from "react";
import Image from "next/image";

export function Logo() {
  const { theme } = useTheme();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // This is only for the logo to avoid hydration mismatch!!
  if (!isMounted) {
    return (
      <Image
        src="/logo-light.png"
        alt="LectureClip"
        width={216}
        height={48}
        className="h-12 w-auto object-contain"
        priority={true}
        fetchPriority="high"
      />
    );
  }

  return (
    <Image
      key={theme}
      src={theme === "dark" ? "/logo-dark.png" : "/logo-light.png"}
      alt="LectureClip"
      width={216}
      height={48}
      className="h-12 w-auto object-contain transition-opacity duration-300"
      priority={true}
      fetchPriority="high"
    />
  );
}
