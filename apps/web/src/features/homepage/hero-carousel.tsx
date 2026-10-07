"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const slides = [
  {
    eyebrow: "ENGINEERING HUB",
    title: "Learn. Connect. Build.",
    description:
      "Discover the people, communities, opportunities and ideas shaping engineering at Chuka University.",
    primaryAction: "Explore Engineering",
    primaryHref: "/academics",
    secondaryAction: "Join the Community",
    secondaryHref: "/auth/register",
    image:
      "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=2200&q=85",
  },
  {
    eyebrow: "ENGINEERING COMMUNITY",
    title: "Find Your Engineering Community.",
    description:
      "Connect with student clubs, technical communities and people who share your passion for engineering.",
    primaryAction: "Explore Clubs",
    primaryHref: "/clubs",
    secondaryAction: "View Events",
    secondaryHref: "/events",
    image:
      "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=2200&q=85",
  },
  {
    eyebrow: "ENGINEERING EVENTS",
    title: "Something Is Always Happening.",
    description:
      "Discover workshops, competitions, seminars, technical talks and other engineering experiences.",
    primaryAction: "Upcoming Events",
    primaryHref: "/events",
    secondaryAction: "Explore Clubs",
    secondaryHref: "/clubs",
    image:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=2200&q=85",
  },
  {
    eyebrow: "ENGINEERING MARKETPLACE",
    title: "Build More. Find What You Need.",
    description:
      "Buy, sell and discover engineering equipment, components, projects and services within the community.",
    primaryAction: "Visit Marketplace",
    primaryHref: "/marketplace",
    secondaryAction: "Start Selling",
    secondaryHref: "/marketplace/sell",
    image:
      "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=2200&q=85",
  },
];

export function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;

    const timer = setInterval(() => {
      setCurrentSlide((current) => (current + 1) % slides.length);
    }, 6000);

    return () => clearInterval(timer);
  }, [paused]);

  const slide = slides[currentSlide];

  const previousSlide = () => {
    setCurrentSlide(
      (current) => (current - 1 + slides.length) % slides.length
    );
  };

  const nextSlide = () => {
    setCurrentSlide((current) => (current + 1) % slides.length);
  };

  return (
    <section
      className="relative min-h-[620px] overflow-hidden bg-[#172033] md:min-h-[680px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Background image */}
      <div
        key={currentSlide}
        className="absolute inset-0 bg-cover bg-center transition-all duration-700"
        style={{
          backgroundImage: `url("${slide.image}")`,
        }}
      />

      {/* Dark gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#07101f]/95 via-[#07101f]/75 to-[#07101f]/25" />

      {/* Bottom gradient */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#07101f]/70 to-transparent" />

      {/* Content */}
      <div className="relative mx-auto flex min-h-[620px] max-w-7xl items-center px-6 py-20 md:min-h-[680px]">
        <div
          key={`content-${currentSlide}`}
          className="max-w-3xl text-white"
        >
          <p className="mb-5 text-sm font-bold uppercase tracking-[0.25em] text-[#7DD3FC]">
            {slide.eyebrow}
          </p>

          <h1 className="max-w-3xl text-5xl font-bold leading-[1.02] tracking-tight md:text-7xl lg:text-8xl">
            {slide.title}
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-7 text-slate-200 md:text-lg md:leading-8">
            {slide.description}
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href={slide.primaryHref}
              className="rounded-lg bg-[#6C7EEA] px-7 py-3.5 text-center text-sm font-semibold text-white shadow-lg transition-all hover:bg-[#596BD6] hover:shadow-xl"
            >
              {slide.primaryAction}
            </Link>

            <Link
              href={slide.secondaryHref}
              className="rounded-lg border border-white/40 bg-white/10 px-7 py-3.5 text-center text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white hover:text-[#172033]"
            >
              {slide.secondaryAction}
            </Link>
          </div>
        </div>
      </div>

      {/* Previous button */}
      <button
        type="button"
        onClick={previousSlide}
        aria-label="Previous slide"
        className="absolute left-5 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/20 text-white backdrop-blur-sm transition-all hover:bg-white hover:text-[#172033] md:flex"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>

      {/* Next button */}
      <button
        type="button"
        onClick={nextSlide}
        aria-label="Next slide"
        className="absolute right-5 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/20 text-white backdrop-blur-sm transition-all hover:bg-white hover:text-[#172033] md:flex"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>

      {/* Slide indicators */}
      <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-2">
        {slides.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => setCurrentSlide(index)}
            aria-label={`Go to slide ${index + 1}`}
            className={`h-1.5 rounded-full transition-all ${
              index === currentSlide
                ? "w-10 bg-white"
                : "w-5 bg-white/40 hover:bg-white/70"
            }`}
          />
        ))}
      </div>

      {/* Slide counter */}
      <div className="absolute bottom-8 right-6 hidden text-sm font-medium text-white/70 md:block">
        <span className="text-white">
          {String(currentSlide + 1).padStart(2, "0")}
        </span>
        <span className="mx-2">/</span>
        {String(slides.length).padStart(2, "0")}
      </div>
    </section>
  );
}