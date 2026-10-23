"use client";

import { useEffect } from "react";
import type { CSSProperties } from "react";
import styles from "./vapor-welcome.module.css";

interface VaporWelcomeProps {
  name: string;
  onComplete: () => void;
}

export default function VaporWelcome({ name, onComplete }: VaporWelcomeProps) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (media.matches) {
      onComplete();
      return;
    }

    const timer = window.setTimeout(onComplete, 1800);

    return () => window.clearTimeout(timer);
  }, [onComplete]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (media.matches) {
      onComplete();
      return;
    }

    const timer = window.setTimeout(onComplete, 1800);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (media.matches) {
      onComplete();
      return;
    }

    const timer = window.setTimeout(onComplete, 1800);

    return () => window.clearTimeout(timer);
  }, [onComplete]);
  const particles = Array.from({ length: 42 }, (_, index) => {
    const angle = index * 2.39996;
    const distance = 35 + ((index * 17) % 105);

    return {
      left: `${50 + Math.cos(angle) * distance * 0.7}%`,
      top: `${50 + Math.sin(angle) * distance * 0.35}%`,
      "--drift-x": `${Math.cos(angle) * (35 + (index % 5) * 12)}px`,
      "--drift-y": `${-35 - (index % 7) * 12}px`,
      "--delay": `${(index % 14) * 25}ms`,
      "--size": `${2 + (index % 3)}px`,
    } as CSSProperties;
  });

  return (
    <section
      className={styles.screen}
      role="status"
      aria-live="polite"
      aria-label={`Welcome back, ${name}`}
    >
      <div className={styles.particles} aria-hidden="true">
        {particles.map((particle, index) => (
          <span key={index} className={styles.particle} style={particle} />
        ))}
      </div>

      <div className={styles.message}>
        <p className={styles.eyebrow}>ENGINEERING HUB</p>
        <h1 className={styles.heading}>
          Welcome back,
          <span className={styles.name}> {name}.</span>
        </h1>
        <p className={styles.subtitle}>Your academic journey continues.</p>
      </div>
    </section>
  );
}
