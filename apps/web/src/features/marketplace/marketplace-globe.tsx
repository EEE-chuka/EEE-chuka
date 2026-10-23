"use client";

import { useState } from "react";

export default function MarketplaceGlobe() {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="marketplace-globe"
      role="img"
      aria-label="Decorative rotating Marketplace globe"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`marketplace-globe__sphere ${
          isHovered ? "marketplace-globe__sphere--paused" : ""
        }`}
      >
        <div className="marketplace-globe__latitude marketplace-globe__latitude--one" />
        <div className="marketplace-globe__latitude marketplace-globe__latitude--two" />
        <div className="marketplace-globe__latitude marketplace-globe__latitude--three" />

        <div className="marketplace-globe__longitude marketplace-globe__longitude--one" />
        <div className="marketplace-globe__longitude marketplace-globe__longitude--two" />

        <div className="marketplace-globe__orbit marketplace-globe__orbit--one">
          <span>TRADE • CONNECT • GROW • </span>
        </div>

        <div className="marketplace-globe__orbit marketplace-globe__orbit--two">
          <span>BUY • SELL • DISCOVER • </span>
        </div>

        <span className="marketplace-globe__core">M</span>
      </div>

      <style jsx>{`
        .marketplace-globe {
          --globe-size: 94px;
          width: var(--globe-size);
          height: var(--globe-size);
          flex: 0 0 var(--globe-size);
          display: grid;
          place-items: center;
          perspective: 500px;
          cursor: default;
        }

        .marketplace-globe__sphere {
          position: relative;
          width: 76px;
          height: 76px;
          border: 1px solid rgba(255, 97, 21, 0.7);
          border-radius: 50%;
          overflow: hidden;
          background:
            radial-gradient(
              circle at 32% 25%,
              rgba(255, 255, 255, 0.95),
              transparent 30%
            ),
            radial-gradient(
              circle at 68% 75%,
              rgba(255, 97, 21, 0.2),
              transparent 48%
            ),
            #fffcf4;
          box-shadow:
            inset -8px -5px 16px rgba(255, 97, 21, 0.12),
            0 0 18px rgba(255, 97, 21, 0.12);
          animation: globe-turn 12s linear infinite;
          transform-style: preserve-3d;
        }

        .marketplace-globe__sphere--paused {
          animation-play-state: paused;
        }

        .marketplace-globe__latitude,
        .marketplace-globe__longitude {
          position: absolute;
          inset: 0;
          border: 1px solid rgba(255, 97, 21, 0.38);
          border-radius: 50%;
          pointer-events: none;
        }

        .marketplace-globe__latitude--one {
          transform: scaleY(0.32);
        }

        .marketplace-globe__latitude--two {
          transform: scaleY(0.62);
        }

        .marketplace-globe__latitude--three {
          transform: scaleY(0.84);
        }

        .marketplace-globe__longitude--one {
          transform: scaleX(0.38);
        }

        .marketplace-globe__longitude--two {
          transform: scaleX(0.7);
        }

        .marketplace-globe__orbit {
          position: absolute;
          left: -19px;
          width: 112px;
          height: 28px;
          overflow: hidden;
          color: #b9470e;
          font-size: 5.5px;
          font-weight: 800;
          letter-spacing: 1.3px;
          white-space: nowrap;
          text-align: center;
          line-height: 28px;
          border-top: 1px solid rgba(255, 97, 21, 0.48);
          border-bottom: 1px solid rgba(255, 97, 21, 0.48);
          background: rgba(255, 252, 244, 0.68);
          pointer-events: none;
        }

        .marketplace-globe__orbit--one {
          top: 15px;
          transform: rotate(-24deg);
        }

        .marketplace-globe__orbit--two {
          top: 36px;
          transform: rotate(24deg);
        }

        .marketplace-globe__core {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;
          color: #ff6115;
          font-size: 25px;
          font-weight: 900;
          letter-spacing: -2px;
          text-shadow: 0 1px 0 #fffcf4;
          pointer-events: none;
        }

        @keyframes globe-turn {
          from {
            transform: rotateY(0deg) rotate(-8deg);
          }
          to {
            transform: rotateY(360deg) rotate(-8deg);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .marketplace-globe__sphere {
            animation: none;
          }
        }

        @media (max-width: 640px) {
          .marketplace-globe {
            --globe-size: 62px;
          }

          .marketplace-globe__sphere {
            width: 52px;
            height: 52px;
          }

          .marketplace-globe__orbit {
            left: -13px;
            width: 78px;
            height: 20px;
            font-size: 4px;
            line-height: 20px;
            letter-spacing: 0.7px;
          }

          .marketplace-globe__orbit--one {
            top: 9px;
          }

          .marketplace-globe__orbit--two {
            top: 24px;
          }

          .marketplace-globe__core {
            font-size: 18px;
          }
        }
      `}</style>
    </div>
  );
}
