import Link from "next/link";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  LibraryBig,
  ArrowRight,
} from "lucide-react";

export const metadata = {
  title: "Academics | Engineering Hub",
  description:
    "Explore the academic services available through Engineering Hub, including curriculum information, learning resources, timetables and examinations.",
};

const academicServices = [
  {
    title: "Curriculum overview",
    description:
      "Get oriented with the Electrical and Electronic Engineering programme, its study years and the progression through the degree.",
    detail: "Programme structure",
    icon: GraduationCap,
  },
  {
    title: "Units and learning resources",
    description:
      "Find unit-related learning materials and reference resources shared for the engineering programme.",
    detail: "Study materials",
    icon: LibraryBig,
  },
  {
    title: "Class timetable",
    description:
      "Keep track of your class schedule, learning sessions, venues and timetable updates.",
    detail: "Class schedule",
    icon: CalendarDays,
  },
  {
    title: "Examinations and exam cards",
    description:
      "Access examination schedules and the exam-card information made available to your class.",
    detail: "Assessment information",
    icon: ClipboardCheck,
  },
];

export default function AcademicsPage() {
  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-[#F7F8FC] text-slate-900">
        <section className="relative isolate overflow-hidden bg-[#201D55] text-white">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 -z-10 h-96 w-96 rounded-full bg-[#7774E8]/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-1/4 -z-10 h-80 w-80 rounded-full bg-[#42B9D5]/15 blur-3xl" />
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-sky-300">
              Engineering Hub · Academics
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
              Your engineering studies, organised in one place.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-white/75 sm:text-lg">
              Explore programme information, learning resources, class
              schedules and examination services provided through the
              Engineering Hub academic portal.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/student/login"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#292469] shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                Access Student Portal <ArrowRight size={17} />
              </Link>
              <a
                href="#academic-services"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
              >
                Explore academic services
              </a>
            </div>
          </div>
        </section>

        <section id="academic-services" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6966D8]">
              Academic services
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              Everything you need to stay on track.
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              A single starting point for the academic information and tools
              that support your engineering journey.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {academicServices.map((service, index) => {
              const Icon = service.icon;
              return (
                <article
                  key={service.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:p-8"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#EEF0FF] text-[#292469]">
                      <Icon size={24} aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold tabular-nums text-slate-300">
                      0{index + 1}
                    </span>
                  </div>
                  <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-[#6966D8]">
                    {service.detail}
                  </p>
                  <h3 className="mt-2 text-xl font-extrabold">{service.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {service.description}
                  </p>
                  <Link
                    href="/student/login"
                    className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#292469] hover:text-[#514BC2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#292469] focus-visible:ring-offset-4"
                  >
                    Sign in to access <ArrowRight size={16} />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#F0F0FF] text-[#292469]">
                <BookOpen size={24} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold">Ready to continue your studies?</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                  Sign in to view the academic information and services available
                  to your student account.
                </p>
              </div>
            </div>
            <Link
              href="/student/login"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#292469] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#201D55] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#292469]/25"
            >
              Go to Student Portal <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
