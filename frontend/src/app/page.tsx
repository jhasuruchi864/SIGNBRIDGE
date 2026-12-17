import { Navbar } from "@/components/layout/Navbar";
import { HeroSection } from "@/components/home/HeroSection";
import { QuickAccessSection } from "@/components/home/QuickAccessSection";
import { CheckCircle2, HeartHandshake, Mail, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main className="flex-1">
        <HeroSection />
        <QuickAccessSection />

        {/* About Section */}
        <section
          id="about"
          aria-labelledby="about-heading"
          className="border-t border-border/70 bg-card/60 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
              <div className="space-y-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  About SignBridge
                </span>
                <h2
                  id="about-heading"
                  className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
                >
                  Built with Deaf &amp; Hard-of-Hearing communities at the center
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground">
                  SignBridge combines computer vision, Indian Sign Language (ISL)
                  education, and accessible design to remove everyday communication
                  barriers in classrooms, workplaces, healthcare, and daily life.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <HeartHandshake className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h3 className="mt-3 font-semibold text-foreground">Inclusive by Design</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    High-contrast typography, keyboard-first navigation, and clear visual hierarchy.
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h3 className="mt-3 font-semibold text-foreground">Privacy First</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Respectful, secure handling of video and communication sessions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features & ISL Academy & Community */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h2 id="features-heading" className="text-lg font-bold text-foreground">
                  Real-Time AI Translation
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Powered by OpenCV, MediaPipe, and PyTorch to recognize hand
                  gestures and bridge conversations in real time.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Sign-to-text &amp; speech output</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Live captions for hearing speakers</span>
                  </li>
                </ul>
              </div>

              <div
                id="isl-academy"
                className="rounded-2xl border border-border bg-card p-6 shadow-sm"
              >
                <h2 className="text-lg font-bold text-foreground">ISL Academy</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Structured Indian Sign Language courses, visual flashcards, and
                  guided practice for families, students, and organizations.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Beginner to advanced ISL tracks</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Interactive visual sign dictionary</span>
                  </li>
                </ul>
              </div>

              <div
                id="community"
                className="rounded-2xl border border-border bg-card p-6 shadow-sm"
              >
                <h2 className="text-lg font-bold text-foreground">Community &amp; Careers</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Connect with Deaf mentors, peer groups, and inclusive
                  employers committed to accessible workplaces.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Inclusive job &amp; internship board</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>Community events &amp; peer support</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section
          id="contact"
          aria-labelledby="contact-heading"
          className="border-t border-border/70 bg-card/60 py-14 sm:py-16"
        >
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Mail className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2
              id="contact-heading"
              className="mt-4 text-2xl font-bold tracking-tight text-foreground"
            >
              Get in touch with SignBridge
            </h2>
            <p className="mt-2 text-base text-muted-foreground">
              Have questions, feedback, or partnership ideas? Reach out to our
              accessibility team anytime.
            </p>
            <div className="mt-6">
              <a
                href="mailto:hello@signbridge.org"
                className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                hello@signbridge.org
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; 2026 SignBridge. All rights reserved.</p>
          <p>Built for Deaf, Hard-of-Hearing, and Hearing communities.</p>
        </div>
      </footer>
    </div>
  );
}
