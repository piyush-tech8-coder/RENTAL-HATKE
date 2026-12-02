"use client";

import { useEffect, useState } from "react";

const WORDS = ["stays", "bikes", "tents", "weekends"];

/** Cycles through rental types in the hero headline. */
export function RotatingWord() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <span key={WORDS[index]} className="word-in gradient-text inline-block" aria-live="polite">
      {WORDS[index]}
    </span>
  );
}
