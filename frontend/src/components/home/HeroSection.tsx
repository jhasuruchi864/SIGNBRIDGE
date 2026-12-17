import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";

export function HeroSection() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left: Copy & CTAs */}
        <div className="space-y-6 text-center lg:col-span-6 lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI-Powered Deaf Accessibility Platform</span>
          </div>

          <h1
            id="hero-heading"
            className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.12]"
          >
            Breaking Barriers.{" "}
            <span className="text-primary">Connecting People.</span>
          </h1>

          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg lg:mx-0">
            An inclusive digital world where Deaf and hearing communities can
            communicate, learn and grow together.
          </p>

          <div className="flex flex-col items-center justify-center gap-3.5 pt-2 sm:flex-row lg:justify-start">
            <Link
              href="#quick-access"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow sm:w-auto"
            >
              <span>Explore SignBridge</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="#isl-academy"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-3.5 text-sm font-semibold text-foreground shadow-sm transition-all hover:border-primary/40 hover:bg-primary/5 sm:w-auto"
            >
              <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Start Learning ISL</span>
            </Link>
          </div>
        </div>

        {/* Right: Friendly Communication Illustration */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-lg rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div
              className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-secondary/40 blur-2xl"
              aria-hidden="true"
            />
            <div
              className="absolute -bottom-6 -left-6 h-28 w-28 rounded-full bg-primary/20 blur-2xl"
              aria-hidden="true"
            />

            <svg
              viewBox="0 0 480 340"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="relative z-10 h-auto w-full"
              role="img"
              aria-label="Illustration of Deaf and hearing people communicating warmly using sign language and live captions"
            >
              {/* Soft background card */}
              <rect
                x="16"
                y="16"
                width="448"
                height="308"
                rx="24"
                fill="#FAF9FF"
              />

              {/* Connection bridge arc */}
              <path
                d="M150 135 C200 75, 280 75, 330 135"
                stroke="#8065D8"
                strokeWidth="3"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />

              {/* Floating sign language / caption bubbles */}
              <rect
                x="178"
                y="54"
                width="124"
                height="40"
                rx="14"
                fill="#FFFFFF"
                stroke="#E7E4F5"
                strokeWidth="2"
              />
              <circle cx="200" cy="74" r="6" fill="#8065D8" />
              <rect x="214" y="69" width="68" height="10" rx="5" fill="#A9C8FF" />

              {/* Left Person (Signing) */}
              <circle cx="132" cy="148" r="34" fill="#A9C8FF" />
              <circle cx="132" cy="142" r="22" fill="#242337" opacity="0.9" />
              <path
                d="M84 268 C84 218, 180 218, 180 268"
                fill="#8065D8"
              />
              {/* Signing hand gesture */}
              <circle cx="184" cy="186" r="18" fill="#FFFFFF" stroke="#8065D8" strokeWidth="2.5" />
              <path
                d="M180 189V180M184 189V177M188 189V181"
                stroke="#8065D8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Right Person (Hearing / Responding) */}
              <circle cx="348" cy="148" r="34" fill="#8065D8" opacity="0.22" />
              <circle cx="348" cy="142" r="22" fill="#242337" opacity="0.9" />
              <path
                d="M300 268 C300 218, 396 218, 396 268"
                fill="#A9C8FF"
              />
              {/* Friendly wave / caption badge */}
              <rect
                x="266"
                y="214"
                width="92"
                height="32"
                rx="12"
                fill="#FFFFFF"
                stroke="#E7E4F5"
                strokeWidth="2"
              />
              <rect x="280" y="226" width="64" height="8" rx="4" fill="#8065D8" opacity="0.7" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
