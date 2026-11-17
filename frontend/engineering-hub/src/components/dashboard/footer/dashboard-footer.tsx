"use client";

import { useEffect, useState } from "react";

export default function DashboardFooter() {
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="border-t border-[#EEEAF5] bg-white px-4 py-5 sm:px-6 lg:px-8">
      <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
        <p className="text-[11px] text-slate-400">
          © {year ?? "2026"} Chuka University Engineering Hub.
        </p>

        <p className="text-[10px] font-bold tracking-[0.2em] text-[#9274D5]">
          LEARN • INNOVATE • ENGINEER
        </p>
      </div>
    </footer>
  );
}