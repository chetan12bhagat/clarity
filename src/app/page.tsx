import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookCheck,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  FileText,
  FlaskConical,
  Flag,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
  WifiOff,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AIHER_FACULTIES, AIHER_PROGRAMMES } from "@/lib/aiher-data";
import { BRAND_CONFIG } from "@/lib/config/brand";

const STEPS = [
  {
    number: "01",
    title: "Pick your branch",
    description:
      "Choose your branch and semester once. Clarity remembers where you study every time you return.",
  },
  {
    number: "02",
    title: "Open a subject",
    description:
      "See past question papers, unit-wise syllabus patterns, and lab practicals side by side.",
  },
  {
    number: "03",
    title: "Revise with focus",
    description:
      "Check off finished units, spot the most repeated topics, and keep downloaded PDFs offline.",
  },
];

const FEATURES = [
  {
    icon: FileText,
    title: "Previous year papers",
    description:
      "Filter by year, mid-sem, end-sem, or re-exam. Read cleanly in-app, save offline, or spot repeated unit questions.",
  },
  {
    icon: Layers,
    title: "Syllabus by unit",
    description:
      "Switch between syllabus patterns like 2019 and 2024, track credits and marking schemes, and check off completed units.",
  },
  {
    icon: FlaskConical,
    title: "Practicals and viva",
    description:
      "Step-by-step aims, theory, procedures, sample code, viva questions, and downloadable lab manual templates.",
  },
  {
    icon: BookmarkCheck,
    title: "Study tools",
    description:
      "Bookmark important papers, keep personal notes per topic, search across subjects, and toggle low-data mode anytime.",
  },
];

const TRUST_ITEMS = [
  {
    icon: ShieldCheck,
    title: "Reviewed uploads",
    description:
      "Every paper uploaded by a CR or topper enters a faculty and admin review queue before students ever see it.",
  },
  {
    icon: Flag,
    title: "Report a wrong file",
    description:
      "Spot an unclear scan, wrong subject code, or outdated syllabus? Flag it in two clicks from any paper or the footer.",
  },
  {
    icon: UserCheck,
    title: "Credit to contributors",
    description:
      "Papers and syllabi always credit their official university archive, board of studies, or verified student contributor.",
  },
];

const FAQS = [
  {
    question: "Is it free?",
    answer:
      "Yes. Clarity is completely free for engineering students—no paywalls, no ads, and no locked previous year papers.",
  },
  {
    question: "Which programmes are covered?",
    answer:
      "All AIHER faculties—Medicine (MBBS, MD/MS), Dental (BDS, MDS), Ayurveda (BAMS), Physiotherapy (BPT), Nursing (B.Sc Nursing), Pharmacy (B.Pharm), Allied Health, and Engineering (FEAT)—with new subjects added progressively by faculty admins.",
  },
  {
    question: "Is this an official AIHER app?",
    answer: BRAND_CONFIG.OFFICIAL_APP
      ? "Yes. Clarity is officially endorsed by Adani Institute of Higher Education and Research (AIHER), Sawangi (Meghe), Wardha."
      : "Clarity is a student-run study resource for AIHER Wardha. It is not an official AIHER website unless stated otherwise.",
  },
  {
    question: "Can I upload papers?",
    answer:
      "Yes. Class representatives and contributors can upload PDFs tagged by branch, semester, subject, year, and exam type. Every upload is reviewed before publishing.",
  },
  {
    question: "Does it work offline?",
    answer:
      "Yes. Any paper you save for offline use is cached by the Clarity service worker so you can open and revise it even with zero signal inside an exam hall corridor or hostel.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader variant="landing" />

      <main id="main-content" className="flex-1">
        {/* Split-Column Editorial Hero */}
        <section className="mx-auto max-w-[var(--container-max)] px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left: Headline, CTAs & Trust */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3.5 py-1 text-xs font-medium text-accent">
                Less hunting. More clarity.
              </span>

              <h1 className="mt-5 font-heading text-4xl font-semibold leading-[1.08] tracking-tight text-text sm:text-6xl">
                Study with{" "}
                <span className="italic text-accent">clarity.</span>
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-text-muted sm:text-lg">
                {BRAND_CONFIG.heroSubtext}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/login?mode=signup"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover"
                >
                  Join Clarity free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center rounded-full border border-border bg-surface-tinted px-6 py-3 text-sm font-medium text-text transition-colors hover:border-border-strong"
                >
                  See how it works
                </a>
              </div>

              <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-text-muted">
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-accent" aria-hidden="true" />
                  Verified uploads
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <WifiOff className="h-4 w-4 text-accent" aria-hidden="true" />
                  Works offline
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <BookCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                  Free for students
                </li>
              </ul>
            </div>

            {/* Right: Editorial Study Photo + Overlapping Sample Subject Card */}
            <div className="lg:col-span-6">
              <div className="relative">
                <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-clarity">
                  <Image
                    src="/images/hero-study.jpg"
                    alt="Neat engineering study desk in soft morning light with open notebook, laptop, and burgundy textbook"
                    width={960}
                    height={640}
                    priority
                    className="h-60 w-full object-cover sm:h-72"
                  />
                </div>
                <div className="relative z-10 mx-2 -mt-10 space-y-3 sm:mx-5">
                  <article className="rounded-3xl border border-border bg-surface p-5 shadow-clarity sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-text-muted">
                          <span className="rounded-full bg-surface-tinted px-2 py-0.5 font-mono text-text">
                            ANAT101
                          </span>{" "}
                          MBBS · First Professional
                        </p>
                        <h2 className="mt-1.5 font-heading text-xl font-semibold text-text">
                          Human Anatomy
                        </h2>
                      </div>
                      <Link
                        href="/subjects/anatomy"
                        className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent hover:bg-accent hover:text-accent-text"
                      >
                        Open sample
                      </Link>
                    </div>
                    <p className="mt-2 text-xs text-text-muted">
                      100-mark Paper I &amp; II · OSCE spotters · Brachial Plexus &amp; Thorax
                    </p>
                  </article>

                  <article className="rounded-3xl border border-border bg-surface p-5 shadow-clarity sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-text-muted">
                          <span className="rounded-full bg-surface-tinted px-2 py-0.5 font-mono text-text">
                            CS401
                          </span>{" "}
                          B.Tech Computer · Semester 4
                        </p>
                        <h2 className="mt-1.5 font-heading text-xl font-semibold text-text">
                          Operating Systems
                        </h2>
                      </div>
                      <Link
                        href="/subjects/operating-systems"
                        className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent hover:bg-accent hover:text-accent-text"
                      >
                        Open sample
                      </Link>
                    </div>
                    <p className="mt-2 text-xs text-text-muted">
                      70-mark End-Sem · 5 units · Most repeated: Semaphores &amp; Banker&apos;s
                    </p>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Every faculty, one place */}
        <section className="border-t border-border bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-[var(--container-max)] px-4 sm:px-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                AIHER Wardha
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold text-text sm:text-4xl">
                Every faculty, one place.
              </h2>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {AIHER_FACULTIES.map((fac) => {
                const count = AIHER_PROGRAMMES.filter((p) => p.faculty_id === fac.id).length;
                return (
                  <Link
                    key={fac.id}
                    href="/browse"
                    className="rounded-2xl border border-border bg-surface-tinted/50 p-5 transition-colors hover:border-border-strong hover:bg-surface"
                  >
                    <p className="font-mono text-xs font-semibold text-accent">{fac.short_name}</p>
                    <h3 className="mt-1.5 font-heading text-lg font-semibold text-text">
                      {fac.name}
                    </h3>
                    <p className="mt-2 text-xs text-text-muted">
                      {count} {count === 1 ? "programme" : "programmes"}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="border-t border-border bg-surface-tinted/70 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-[var(--container-max)] px-4 sm:px-6">
            <div className="grid items-end gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                  The intentional flow
                </p>
                <h2 className="mt-2 font-heading text-3xl font-semibold text-text sm:text-4xl">
                  Less searching through group chats.{" "}
                  <span className="italic text-accent">More steady revision.</span>
                </h2>
              </div>
              <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-clarity-sm lg:col-span-5">
                <Image
                  src="/images/exam-prep.jpg"
                  alt="Printed engineering question papers clipped beside a highlighted syllabus checklist and brass pen"
                  width={800}
                  height={480}
                  className="h-44 w-full object-cover"
                />
              </div>
            </div>

            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((step) => (
                <li
                  key={step.number}
                  className="rounded-2xl border border-border bg-surface p-6 shadow-clarity-sm"
                >
                  <span className="inline-flex rounded-full bg-accent-soft px-3 py-1 font-mono text-xs font-semibold text-accent">
                    {step.number}
                  </span>
                  <h3 className="mt-4 font-heading text-xl font-semibold text-text">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features grid */}
        <section id="features" className="py-16 sm:py-20">
          <div className="mx-auto max-w-[var(--container-max)] px-4 sm:px-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Thoughtful capabilities
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold text-text sm:text-4xl">
                Everything a subject needs, neatly in three tabs.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-border bg-surface p-6 shadow-clarity-sm"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-heading text-xl font-semibold text-text">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-text-muted">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Trust & Moderation (High-contrast dark band matching Mingle) */}
        <section
          id="trust"
          className="bg-[#241D1D] py-16 text-[#FAF7F2] sm:py-20"
        >
          <div className="mx-auto max-w-[var(--container-max)] px-4 sm:px-6">
            <div className="grid items-end gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#E5A3B2]">
                  Trust &amp; moderation
                </p>
                <h2 className="mt-2 font-heading text-3xl font-semibold text-[#FAF7F2] sm:text-4xl">
                  Less guesswork. Every file checked before it goes live.
                </h2>
              </div>
              <div className="overflow-hidden rounded-2xl border border-[#3D3333] bg-[#2F2626] shadow-clarity-sm lg:col-span-5">
                <Image
                  src="/images/library-calm.jpg"
                  alt="Quiet college library study table with stacked engineering textbooks and burgundy notebook"
                  width={800}
                  height={480}
                  className="h-44 w-full object-cover"
                />
              </div>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {TRUST_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="rounded-2xl border border-[#3D3333] bg-[#2F2626] p-6"
                  >
                    <Icon className="h-5 w-5 text-[#E5A3B2]" aria-hidden="true" />
                    <h3 className="mt-4 font-heading text-xl font-semibold text-[#FAF7F2]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#D6CEC6]">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="py-16 sm:py-20" aria-labelledby="faq-heading">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Got questions?
              </p>
              <h2 id="faq-heading" className="mt-2 font-heading text-3xl font-semibold text-text">
                Common questions
              </h2>
            </div>

            <div className="mt-8 space-y-3">
              {FAQS.map((faq) => (
                <details
                  key={faq.question}
                  className="clarity-faq group rounded-2xl border border-border bg-surface px-5 py-4 shadow-clarity-sm"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-medium text-text sm:text-base">
                    <span>{faq.question}</span>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-text-muted">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA (Deep burgundy gradient matching Mingle) */}
        <section className="bg-gradient-to-br from-[#6B2D3C] to-[#4A1D28] py-16 text-[#FAF7F2] sm:py-20">
          <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
            <h2 className="font-heading text-3xl font-semibold text-[#FAF7F2] sm:text-4xl">
              Ready for your next exam?
            </h2>
            <p className="mt-3 text-base text-[#F3E8EA]">
              Find what you need and start revising.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/login?mode=signup"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FAF7F2] px-6 py-3 text-sm font-medium text-[#6B2D3C] transition-colors hover:bg-white sm:w-auto"
              >
                Join Clarity free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/browse"
                className="inline-flex w-full items-center justify-center rounded-full border border-[#FAF7F2]/35 px-6 py-3 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#FAF7F2]/10 sm:w-auto"
              >
                Browse subjects
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
