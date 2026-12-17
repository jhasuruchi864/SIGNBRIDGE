import Link from "next/link";
import {
  BookOpen,
  Briefcase,
  GraduationCap,
  Languages,
  MessageSquare,
  PhoneCall,
} from "lucide-react";

const QUICK_ACCESS_ITEMS = [
  {
    title: "Smart Communication",
    description:
      "Translate sign language to text & speech in real time for effortless two-way conversations.",
    href: "#features",
    icon: MessageSquare,
    accent: "bg-primary/10 text-primary",
  },
  {
    title: "Learn Sign Language",
    description:
      "Interactive Indian Sign Language (ISL) lessons designed for beginners, families, and allies.",
    href: "#isl-academy",
    icon: BookOpen,
    accent: "bg-secondary/40 text-foreground",
  },
  {
    title: "Sign Dictionary",
    description:
      "Searchable visual dictionary of everyday signs, phrases, and regional expressions.",
    href: "#isl-academy",
    icon: Languages,
    accent: "bg-primary/10 text-primary",
  },
  {
    title: "Accessible Education",
    description:
      "Visual-first learning modules, captioned resources, and inclusive classroom tools.",
    href: "#about",
    icon: GraduationCap,
    accent: "bg-secondary/40 text-foreground",
  },
  {
    title: "Career Opportunities",
    description:
      "Discover inclusive employers, Deaf-friendly workplaces, and community mentorship.",
    href: "#community",
    icon: Briefcase,
    accent: "bg-primary/10 text-primary",
  },
  {
    title: "Emergency Help",
    description:
      "One-tap accessible emergency assistance with instant text and location sharing.",
    href: "#contact",
    icon: PhoneCall,
    accent: "bg-secondary/40 text-foreground",
  },
];

export function QuickAccessSection() {
  return (
    <section
      id="quick-access"
      aria-labelledby="quick-access-heading"
      className="py-10 sm:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="quick-access-heading"
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            What would you like to do today?
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Choose a pathway to start communicating, learning, or connecting
            with the SignBridge community.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_ACCESS_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="group flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${item.accent}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center text-sm font-medium text-primary">
                  Explore &rarr;
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
