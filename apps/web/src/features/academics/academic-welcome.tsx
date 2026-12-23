"use client";

import { useEffect, useState } from "react";

interface AcademicWelcomeProps {
  greeting: string;
  studentName: string;
}

export default function AcademicWelcome({
  greeting,
  studentName,
}: AcademicWelcomeProps) {
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setVisible(false);
    }, 1200);

    const removeTimer = window.setTimeout(() => {
      setMounted(false);
    }, 1550);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      aria-live="polite"
      className={`overflow-hidden transition-[opacity,transform,max-height,margin]
        duration-300 ease-out motion-reduce:transition-none
        ${
          visible
            ? "mb-5 max-h-24 translate-y-0 opacity-100"
            : "mb-0 max-h-0 translate-y-1 opacity-0"
        }`}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6C7EEA]">
        Welcome back
      </p>

      <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#29258F] sm:text-3xl">
        {greeting}, {studentName}.
      </h1>
    </div>
  );
}
