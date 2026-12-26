
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface HeroSlide {
  id: string;
  title: string;
  description: string | null;
  altText: string | null;
  imageUrl: string;
  buttonText: string | null;
  linkUrl: string | null;
}

const fallbackSlides: HeroSlide[] = [
  {
    id: "fallback-1",
    title: "Learn. Connect. Build.",
    description:
      "Discover the people, communities, opportunities and ideas shaping engineering at Chuka University.",
    altText: "Engineering students participating in an engineering event",
    imageUrl: "/homepage/engineering-day.jpg",
    buttonText: "Explore Engineering",
    linkUrl: "#explore",
  },
  {
    id: "fallback-2",
    title: "Find Your Engineering Community.",
    description:
      "Connect with student clubs, technical communities and people who share your passion for engineering.",
    altText: "Engineering students discussing a project",
    imageUrl: "/homepage/engineering-discussion.jpg",
    buttonText: "Explore Communities",
    linkUrl: "#communities",
  },
  {
    id: "fallback-3",
    title: "Something Is Always Happening.",
    description:
      "Discover workshops, competitions, seminars, technical talks and other engineering experiences.",
    altText: "Students working on a robotics engineering project",
    imageUrl: "/homepage/robotics-project.jpg",
    buttonText: "Upcoming Events",
    linkUrl: "#upcoming-events",
  },
  {
    id: "fallback-4",
    title: "Build More. Find What You Need.",
    description:
      "Buy, sell and discover engineering equipment, components, projects and services within the community.",
    altText: "Engineering students attending a practical session",
    imageUrl: "/homepage/engineering-session.jpg",
    buttonText: "Visit Marketplace",
    linkUrl: "/marketplace",
  },
];

const TRANSITION_DURATION = 1200;
const SLIDE_INTERVAL = 6000;

export function HeroCarousel() {
 const [slides, setSlides] = useState<HeroSlide[]>([]);
const [isLoading, setIsLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [previousSlideIndex, setPreviousSlideIndex] = useState<number | null>(
    null
  );
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // --------------------------------------------------
  // SLIDE TRANSITION
  // --------------------------------------------------

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (
        nextIndex === currentSlide ||
        nextIndex < 0 ||
        nextIndex >= slides.length ||
        isTransitioning
      ) {
        return;
      }

      setPreviousSlideIndex(currentSlide);
      setCurrentSlide(nextIndex);
      setIsTransitioning(true);
    },
    [currentSlide, slides.length, isTransitioning]
  );

  // --------------------------------------------------
  // FETCH ACTIVE HERO SLIDES
  // --------------------------------------------------

useEffect(() => {
  let cancelled = false;

  async function fetchSlides() {
    try {
      const response = await fetch("/api/homepage/slides/active", {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch homepage slides.");
      }

      const result = await response.json();

      if (!Array.isArray(result.data)) {
        throw new Error("Invalid homepage slides response.");
      }

      if (!cancelled) {
        const activeSlides: HeroSlide[] = result.data;

        // Use configured slides whenever they exist.
        // Only use fallbacks when no active slides are configured.
        const slidesToDisplay =
          activeSlides.length > 0
            ? activeSlides
            : fallbackSlides;

        setSlides(slidesToDisplay);
        setCurrentSlide(0);
        setPreviousSlideIndex(null);
        setIsTransitioning(false);
      }
    } catch (error) {
      console.error("Homepage slides error:", error);

      // Keep the public homepage usable when the slides API is unavailable.
      // Configured slides take precedence whenever the API responds successfully.
      if (!cancelled) {
        setSlides(fallbackSlides);
        setCurrentSlide(0);
        setPreviousSlideIndex(null);
        setIsTransitioning(false);
      }
    } finally {
      if (!cancelled) {
        setIsLoading(false);
      }
    }
  }

  void fetchSlides();

  return () => {
    cancelled = true;
  };
}, []);

  // --------------------------------------------------
  // FINISH TRANSITION
  // --------------------------------------------------

  useEffect(() => {
    if (!isTransitioning) return;

    const timer = setTimeout(() => {
      setIsTransitioning(false);
      setPreviousSlideIndex(null);
    }, TRANSITION_DURATION);

    return () => clearTimeout(timer);
  }, [isTransitioning, currentSlide]);

  // --------------------------------------------------
  // REDUCED MOTION PREFERENCE
  // --------------------------------------------------

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReducedMotion(mediaQuery.matches);
    syncPreference();
    mediaQuery.addEventListener("change", syncPreference);
    return () => mediaQuery.removeEventListener("change", syncPreference);
  }, []);

  // --------------------------------------------------
  // AUTOMATIC SLIDE ROTATION
  // --------------------------------------------------

  useEffect(() => {
    if (paused || reducedMotion || slides.length <= 1 || isTransitioning) {
      return;
    }

    const timer = setTimeout(() => {
      const nextIndex = (currentSlide + 1) % slides.length;
      goToSlide(nextIndex);
    }, SLIDE_INTERVAL);

    return () => clearTimeout(timer);
  }, [
    paused,
    reducedMotion,
    slides.length,
    isTransitioning,
    currentSlide,
    goToSlide,
  ]);


  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  const handlePrevious = useCallback(() => {
    const nextIndex = (currentSlide - 1 + slides.length) % slides.length;
    goToSlide(nextIndex);
  }, [currentSlide, slides.length, goToSlide]);

  const handleNext = useCallback(() => {
    const nextIndex = (currentSlide + 1) % slides.length;
    goToSlide(nextIndex);
  }, [currentSlide, slides.length, goToSlide]);

  // No active slides: don't render an empty hero.
 // Keep the hero area stable while configured slides load.
if (isLoading) {
  return (
    <section
      className="min-h-[620px] bg-[var(--eh-surface-raised)] md:min-h-[680px]"
      aria-label="Loading homepage hero"
    />
  );
}

// No active slides available.
if (slides.length === 0) {
  return null;
}

  const slide = slides[currentSlide];

  const previousSlide =
    previousSlideIndex !== null ? slides[previousSlideIndex] : null;

  return (
    <section
      className="relative min-h-[620px] overflow-hidden bg-[var(--eh-surface-raised)] md:min-h-[680px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Previous image - fades out */}
      {isTransitioning && previousSlide && (
        <div
          key={`previous-${previousSlide.id}`}
          role="img"
          aria-label={previousSlide.altText || previousSlide.title}
          className="hero-slide-exit absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url("${previousSlide.imageUrl}")`,
          }}
        />
      )}

      {/* Current image - fades in and slowly zooms */}
      <div
        key={slide.id}
        role="img"
        aria-label={slide.altText || slide.title}
        className={`absolute inset-0 bg-cover bg-center ${
          isTransitioning ? "hero-slide-enter" : "hero-slide-idle"
        }`}
        style={{
          backgroundImage: `url("${slide.imageUrl}")`,
        }}
      />

      {/* Dark gradient overlay */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(90deg, color-mix(in srgb, var(--eh-background) 96%, transparent) 0%, color-mix(in srgb, var(--eh-background) 78%, transparent) 58%, color-mix(in srgb, var(--eh-background) 24%, transparent) 100%)",
        }}
      />

      {/* Bottom gradient */}
      <div
        className="absolute inset-x-0 bottom-0 h-40"
        style={{
          backgroundImage:
            "linear-gradient(to top, color-mix(in srgb, var(--eh-background) 75%, transparent), transparent)",
        }}
      />

      {/* Content */}
      <div className="relative mx-auto flex min-h-[620px] max-w-7xl items-center px-6 py-20 md:min-h-[680px]">
        <div
          key={`content-${slide.id}`}
          className={`max-w-3xl text-white ${
            isTransitioning ? "hero-content-enter" : ""
          }`}
        >
          <p className="mb-5 text-sm font-bold uppercase tracking-[0.25em] text-[var(--eh-accent-strong)]">
            ENGINEERING HUB
          </p>

          <h1 className="max-w-3xl text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl lg:text-8xl">
            {slide.title}
          </h1>

          {slide.description && (
            <p className="mt-7 max-w-2xl text-base leading-7 text-slate-200 md:text-lg md:leading-8">
              {slide.description}
            </p>
          )}

          {slide.buttonText && slide.linkUrl && (
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href={slide.linkUrl}
                className="rounded-lg bg-[var(--eh-accent)] px-7 py-3.5 text-center text-sm font-semibold text-[var(--eh-accent-contrast)] shadow-lg transition-all hover:brightness-110 hover:shadow-xl"
              >
                {slide.buttonText}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Previous button */}
      {slides.length > 1 && (
        <button
          type="button"
          onClick={handlePrevious}
          disabled={isTransitioning}
          aria-label="Previous slide"
          className="absolute left-5 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/20 text-white backdrop-blur-sm transition-all hover:bg-white hover:text-[var(--eh-accent-contrast)] disabled:cursor-not-allowed disabled:opacity-50 md:flex"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
      )}

      {/* Next button */}
      {slides.length > 1 && (
        <button
          type="button"
          onClick={handleNext}
          disabled={isTransitioning}
          aria-label="Next slide"
          className="absolute right-5 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/20 text-white backdrop-blur-sm transition-all hover:bg-white hover:text-[#172033] disabled:cursor-not-allowed disabled:opacity-50 md:flex"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      )}

      {/* Slide indicators */}
      {slides.length > 1 && (
        <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-2">
          {slides.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goToSlide(index)}
              disabled={isTransitioning}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === currentSlide ? "true" : undefined}
              className={`h-1.5 rounded-full transition-all disabled:cursor-not-allowed ${
                index === currentSlide
                  ? "w-10 bg-[var(--eh-accent)]"
                  : "w-5 bg-white/40 hover:bg-[var(--eh-accent)]"
              }`}
            />
          ))}
        </div>
      )}

      {/* Slide counter */}
      {slides.length > 1 && (
        <div className="absolute bottom-8 right-6 hidden text-sm font-medium text-white/70 md:block">
          <span className="text-white">
            {String(currentSlide + 1).padStart(2, "0")}
          </span>
          <span className="mx-2">/</span>
          {String(slides.length).padStart(2, "0")}
        </div>
      )}

      {/* Animation styles */}
      <style jsx>{`
        @keyframes heroSlideEnter {
          from {
            opacity: 0;
            transform: scale(1.12);
          }
          to {
            opacity: 1;
            transform: scale(1.02);
          }
        }

        @keyframes heroSlideExit {
          from {
            opacity: 1;
            transform: scale(1);
          }
          to {
            opacity: 0;
            transform: scale(1.04);
          }
        }

        @keyframes heroSlideIdle {
          from {
            transform: scale(1.02);
          }
          to {
            transform: scale(1.08);
          }
        }

        @keyframes heroContentEnter {
          from {
            opacity: 0;
            transform: translateY(22px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .hero-slide-enter {
          animation: heroSlideEnter 1.2s ease-in-out forwards;
        }

        .hero-slide-exit {
          animation: heroSlideExit 1.2s ease-in-out forwards;
        }

        .hero-slide-idle {
          animation: heroSlideIdle 6s ease-in-out infinite alternate;
        }

        .hero-content-enter {
          animation: heroContentEnter 0.8s ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-slide-enter,
          .hero-slide-exit,
          .hero-slide-idle,
          .hero-content-enter {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}


