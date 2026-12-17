import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";

export function HeroSection() {
  return (
    <section
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden py-10 sm:py-14 lg:py-16"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left: Copy & CTAs */}
        <div className="space-y-5 text-center lg:col-span-6 lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI-Powered Deaf Accessibility Platform</span>
          </div>

          <h1
            id="hero-heading"
            className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]"
          >
            Breaking Barriers.{" "}
            <span className="text-primary">Connecting People.</span>
          </h1>

          <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg lg:mx-0">
            An inclusive digital world where Deaf and hearing communities can
            communicate, learn and grow together.
          </p>

          <div className="flex flex-col items-center justify-center gap-3.5 pt-1 sm:flex-row lg:justify-start">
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

        {/* Right: Friendly Human Illustration of ISL Communication */}
        <div className="lg:col-span-6">
          <div className="mx-auto max-w-lg rounded-3xl border border-border bg-white p-4 shadow-sm sm:p-6">
            <svg
              viewBox="0 0 520 340"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-auto w-full"
              role="img"
              aria-label="Illustration of a Deaf person signing in Indian Sign Language and a hearing person understanding through a shared communication bubble"
            >
              {/* Clean white canvas with subtle lavender/blue ground */}
              <rect width="520" height="340" rx="20" fill="#FFFFFF" />
              <ellipse cx="145" cy="298" rx="95" ry="14" fill="#EDE9FE" />
              <ellipse cx="375" cy="298" rx="95" ry="14" fill="#DBEAFE" />

              {/* Center Communication Bubble */}
              <rect
                x="184"
                y="42"
                width="152"
                height="54"
                rx="16"
                fill="#FAF9FF"
                stroke="#8065D8"
                strokeWidth="2"
              />
              <path
                d="M206 96L194 110L222 96"
                fill="#FAF9FF"
                stroke="#8065D8"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Caption text inside bubble */}
              <text
                x="260"
                y="67"
                textAnchor="middle"
                fill="#242337"
                fontSize="12"
                fontWeight="600"
                fontFamily="system-ui, sans-serif"
              >
                &ldquo;Hello! Nice to meet you&rdquo;
              </text>
              <text
                x="260"
                y="84"
                textAnchor="middle"
                fill="#8065D8"
                fontSize="10"
                fontWeight="600"
                fontFamily="system-ui, sans-serif"
              >
                ISL &bull; Live Translation
              </text>

              {/* LEFT CHARACTER: Deaf Person Signing */}
              {/* Torso */}
              <path
                d="M84 294C84 236 112 206 145 206C178 206 206 236 206 294H84Z"
                fill="#8065D8"
              />
              {/* Collar */}
              <path
                d="M128 206L145 224L162 206"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Neck */}
              <rect x="135" y="182" width="20" height="26" rx="8" fill="#F3C6B6" />
              {/* Hair back */}
              <circle cx="145" cy="140" r="40" fill="#242337" />
              {/* Face */}
              <circle cx="145" cy="146" r="33" fill="#F3C6B6" />
              {/* Hair front */}
              <path
                d="M112 140C114 118 134 108 156 112C170 115 178 128 178 140C165 130 132 128 112 140Z"
                fill="#242337"
              />
              {/* Eyes & Warm Smile */}
              <circle cx="134" cy="146" r="3" fill="#242337" />
              <circle cx="156" cy="146" r="3" fill="#242337" />
              <path
                d="M136 161C141 167 150 167 155 161"
                stroke="#242337"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Signing Arm & Hand (Raised in ISL greeting) */}
              <path
                d="M188 232C206 218 214 198 212 178"
                stroke="#8065D8"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <circle cx="212" cy="170" r="13" fill="#F3C6B6" />
              {/* Fingers signing */}
              <path
                d="M206 162V151M211 160V148M216 161V150M220 165L226 157"
                stroke="#F3C6B6"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* Motion arcs around signing hand */}
              <path
                d="M229 152C235 158 236 167 232 174"
                stroke="#8065D8"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* RIGHT CHARACTER: Hearing Person Understanding */}
              {/* Torso */}
              <path
                d="M314 294C314 236 342 206 375 206C408 206 436 236 436 294H314Z"
                fill="#A9C8FF"
              />
              {/* Collar */}
              <path
                d="M358 206L375 224L392 206"
                stroke="#242337"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Neck */}
              <rect x="365" y="182" width="20" height="26" rx="8" fill="#E8B49A" />
              {/* Hair */}
              <path
                d="M339 144C339 116 356 102 376 102C396 102 411 116 411 144V162H339V144Z"
                fill="#242337"
              />
              {/* Face */}
              <circle cx="375" cy="146" r="33" fill="#E8B49A" />
              {/* Hair fringe */}
              <path
                d="M342 136C352 122 392 120 408 136C402 114 352 112 342 136Z"
                fill="#242337"
              />
              {/* Eyes & Understanding Smile */}
              <circle cx="364" cy="146" r="3" fill="#242337" />
              <circle cx="386" cy="146" r="3" fill="#242337" />
              <path
                d="M366 161C371 167 380 167 385 161"
                stroke="#242337"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Friendly Open Hand / Listening Gesture */}
              <path
                d="M332 234C316 222 308 206 310 190"
                stroke="#A9C8FF"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <circle cx="310" cy="184" r="12" fill="#E8B49A" />
              {/* Subtle sound/understanding check badge */}
              <circle cx="342" cy="108" r="11" fill="#8065D8" />
              <path
                d="M337 108L340.5 111.5L347.5 104.5"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
