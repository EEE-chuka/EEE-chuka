"use client";

import { Check, Leaf, Waves } from "lucide-react";
import { useEngineeringHubTheme } from "./theme-provider";

type ThemeSwitcherProps = {
  compact?: boolean;
};

export function ThemeSwitcher({ compact = false }: ThemeSwitcherProps) {
  const { theme, setTheme } = useEngineeringHubTheme();

  const options = [
    {
      value: "ocean" as const,
      label: "Ocean Blue",
      description: "Midnight navy with electric-blue accents",
      icon: Waves,
    },
    {
      value: "circuit" as const,
      label: "Circuit Green",
      description: "Dark surfaces with NVIDIA-inspired green accents",
      icon: Leaf,
    },
  ];

  return (
    <div
      role="group"
      aria-label="Choose Engineering Hub theme"
      className={compact ? "flex items-center gap-1" : "grid gap-2 sm:grid-cols-2"}
    >
      {options.map((option) => {
        const Icon = option.icon;
        const active = theme === option.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            aria-label={`Use ${option.label} theme`}
            title={option.description}
            onClick={() => setTheme(option.value)}
            className={[
              compact
                ? "inline-flex h-9 w-9 min-h-0 items-center justify-center rounded-xl border p-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eh-accent)] focus-visible:ring-offset-2"
                : "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eh-accent)] focus-visible:ring-offset-2",
              active
                ? "border-[var(--eh-accent)] bg-[var(--eh-accent-soft)] text-[var(--eh-accent-strong)]"
                : "border-[var(--eh-border)] bg-[var(--eh-surface)] text-[var(--eh-muted)] hover:border-[var(--eh-accent)] hover:text-[var(--eh-text)]",
            ].join(" ")}
          >
            <Icon size={15} aria-hidden="true" />
            {!compact && <span>{option.label}</span>}
            {compact && <span className="hidden 2xl:inline">{option.label}</span>}
            {active && !compact && <Check size={13} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
