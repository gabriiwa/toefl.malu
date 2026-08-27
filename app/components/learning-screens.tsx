"use client";

/* eslint-disable @next/next/no-html-link-for-pages -- native navigation is required by the Sites runtime */

import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  FileText,
  Gauge,
  Headphones,
  Mic2,
  Play,
  Target,
  X,
} from "lucide-react";
import { lessonLibrary, type Lesson, type LessonSection } from "@/content/lessons";
import type { StudyPlanDay } from "@/lib/study-plan";

type IconType = ComponentType<{ size?: number; className?: string }>;
type StudyPlanRecord = {
  id: string;
  startDate: string;
  endDate: string | null;
  source: string;
  version: number;
  createdAt: string;
  days: StudyPlanDay[];
};

const sectionIcons: Record<LessonSection, IconType> = {
  Reading: BookOpen,
  Listening: Headphones,
  Speaking: Mic2,
  Writing: FileText,
};
const sectionClasses: Record<LessonSection, string> = {
  Reading: "bg-emerald-50 text-emerald-700",
  Listening: "bg-blue-50 text-blue-700",
  Speaking: "bg-orange-50 text-orange-700",
  Writing: "bg-violet-50 text-violet-700",
};

function Header({ eyebrow, title, text, action }: { eyebrow: string; title: string; text: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-2 text-[10px] font-extrabold tracking-[.14em] text-[#87928f]">{eyebrow}</p><h1 className="mb-1 font-[family-name:var(--font-display)] text-3xl font-bold tracking-[-.04em] sm:text-4xl">{title}</h1><p className="mb-0 text-sm text-[#6f7d79]">{text}</p></div>{action}</div>;
}
function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[#e2e7e3] bg-white ${className}`}>{children}</section>;
}
function primaryLink(href: string, children: ReactNode) {
  return <a href={href} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174f47] px-4 py-3 text-xs font-extrabold text-white shadow-[0_7px_18px_rgba(23,79,71,.15)]">{children}</a>;
}
function prettySkill(value: string) {
  return value.replace(/^[rlsw]_/, "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return hours ? `${hours}h${remaining ? ` ${remaining}m` : ""}` : `${remaining}m`;
}
function readableDate(value: string) {
  const date = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
}
function activityHref(activity: string, section: string) {
  if (/lesson/i.test(activity)) return "/learn";
  if (/test/i.test(activity)) return "/mocks";
  if (/review/i.test(activity)) return "/mistakes";
  return section.toLowerCase() === "speaking" ? "/speaking" : "/practice";
}

export function StudyPlanScreen({ signedIn }: { signedIn: boolean }) {
  const [plan, setPlan] = useState<StudyPlanRecord | null>(null);
  const [loading, setLoading] = useState(signedIn);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/study-plan", { cache: "no-store" });
        const data = await response.json() as { plan?: StudyPlanRecord | null; error?: string };
        if (!response.ok) throw new Error(data.error ?? "Your study plan could not be loaded.");
        if (!cancelled) setPlan(data.plan ?? null);
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Your study plan could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [signedIn]);

  if (!signedIn) return <><Header eyebrow="ADAPTIVE WEEK" title="Your study plan" text="Sign in to load the schedule generated from your diagnostic." /><Card className="p-8 text-center"><CalendarDays className="mx-auto mb-3 text-[#2b7a68]" /><h2 className="text-lg font-bold">Your plan is tied to your account</h2><p className="text-xs text-[#6f7d79]">Sign in, complete the diagnostic, and your personalized weekly schedule will appear here.</p>{primaryLink("/signin-with-chatgpt?return_to=%2Fplan", <>Sign in <ArrowRight size={14} /></>)}</Card></>;
  if (loading) return <><Header eyebrow="ADAPTIVE WEEK" title="Your study plan" text="Loading the schedule generated from your saved evidence." /><Card className="p-8 text-sm text-[#6f7d79]">Loading your generated plan…</Card></>;
  if (error) return <><Header eyebrow="ADAPTIVE WEEK" title="Your study plan" text="The saved schedule could not be displayed." /><Card className="p-8 text-center"><AlertCircle className="mx-auto mb-3 text-red-700" /><h2 className="text-lg font-bold">Plan unavailable</h2><p className="text-xs text-[#6f7d79]">{error}</p></Card></>;
  if (!plan) return <><Header eyebrow="ADAPTIVE WEEK" title="Your study plan" text="Your plan is generated only after the diagnostic has enough saved responses." /><Card className="p-8 text-center"><Gauge className="mx-auto mb-3 text-[#2b7a68]" /><h2 className="text-lg font-bold">No generated plan yet</h2><p className="mx-auto max-w-lg text-xs leading-5 text-[#6f7d79]">Complete the diagnostic to turn your schedule preferences and weakest measured skills into a weekly plan.</p>{primaryLink("/diagnostic", <>Take the diagnostic <ArrowRight size={14} /></>)}</Card></>;

  const totalMinutes = plan.days.reduce((sum, item) => sum + item.minutes, 0);
  const weakest = [...plan.days].sort((a, b) => a.focus.mastery - b.focus.mastery)[0]?.focus;
  return <>
    <Header eyebrow="ADAPTIVE WEEK" title="Your study plan" text="This is the latest schedule generated from your diagnostic and saved study preferences." action={<a href="/settings" className="inline-flex items-center gap-2 rounded-xl border border-[#d9dfdb] bg-white px-4 py-3 text-xs font-extrabold"><CalendarDays size={15} /> Adjust schedule</a>} />
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card className="p-5 sm:p-7">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center"><div><h2 className="font-[family-name:var(--font-display)] text-lg font-bold">Generated {readableDate(plan.startDate)}</h2><p className="m-0 text-[10px] text-[#87928f]">{plan.days.length} study days · version {plan.version}</p></div><span className="text-xs font-bold text-[#52615d]">{duration(totalMinutes)} planned</span></div>
        <div className="space-y-3">{plan.days.map((item, index) => <div key={`${item.day}-${index}`} className="rounded-xl border border-[#e7ebe8] p-4">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div className="flex items-start gap-4"><span className="grid min-w-14 place-items-center rounded-lg bg-[#f3f6f3] px-2 py-2 text-center"><small className="text-[8px] font-black tracking-wider text-[#87928f]">{item.day.slice(0, 3).toUpperCase()}</small><strong className="text-sm">{item.minutes}m</strong></span><div><span className="text-[9px] font-black uppercase tracking-wider text-[#87928f]">{item.focus.section}</span><h3 className="m-0 text-sm font-bold">{prettySkill(item.focus.skill)}</h3><p className="m-0 text-[10px] text-[#6f7d79]">Saved mastery baseline · {Math.round(item.focus.mastery * 100)}%</p></div></div><a href={activityHref("Adaptive practice", item.focus.section)} aria-label={`Start ${item.day} session`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174f47] px-3 py-2.5 text-xs font-bold text-white"><Play size={13} /> Start</a></div>
          <div className="mt-3 flex flex-wrap gap-2">{item.activities.map((activity) => <a key={activity} href={activityHref(activity, item.focus.section)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#f3f6f3] px-2.5 py-2 text-[10px] font-bold text-[#52615d]"><Check size={12} />{activity}<ChevronRight size={12} /></a>)}</div>
        </div>)}</div>
      </Card>
      <aside className="space-y-4"><Card className="p-5"><p className="mb-2 text-[9px] font-black tracking-widest text-[#87928f]">PLAN LOGIC</p><h3 className="font-bold">Why this schedule?</h3><p className="mt-3 text-xs leading-5 text-[#6f7d79]">The generator orders your lowest saved mastery areas first, then spreads the weekly workload across your preferred days.{weakest ? ` ${prettySkill(weakest.skill)} in ${weakest.section} is the lowest priority baseline in this plan.` : ""}</p></Card><Card className="p-5"><div className="flex items-center gap-3"><Clock3 className="text-[#2b7a68]" size={22} /><div><strong className="text-sm">{duration(totalMinutes)} scheduled</strong><p className="m-0 text-[10px] text-[#6f7d79]">Across {plan.days.length} focused sessions</p></div></div></Card><Card className="p-5"><p className="text-[9px] font-black tracking-widest text-[#87928f]">SOURCE</p><p className="mb-0 text-xs text-[#6f7d79]">Generated from your {plan.source} on {readableDate(plan.createdAt)}. A later diagnostic will create a newer plan without rewriting this history.</p></Card></aside>
    </div>
  </>;
}

function LessonBlock({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <section className="text-sm leading-6 text-[#596662]"><div className="mb-3 flex items-center gap-3"><span className="text-[9px] font-black text-[#2b7a68]">{number}</span><h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#1f2b2a]">{title}</h2></div>{children}</section>;
}
function lessonPracticeHref(lesson: Lesson) {
  return lesson.section === "Speaking" ? "/speaking" : "/practice";
}

export function LearnScreen() {
  const [section, setSection] = useState<"All" | LessonSection>("All");
  const [level, setLevel] = useState<"All levels" | Lesson["level"]>("All levels");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const selected = lessonLibrary.find((lesson) => lesson.slug === selectedSlug) ?? null;
  const visible = useMemo(() => lessonLibrary.filter((lesson) => (section === "All" || lesson.section === section) && (level === "All levels" || lesson.level === level)), [level, section]);

  if (selected) {
    const Icon = sectionIcons[selected.section];
    const practiceHref = lessonPracticeHref(selected);
    return <><button onClick={() => setSelectedSlug(null)} className="mb-5 flex items-center gap-2 text-xs font-bold text-[#52615d]"><ArrowRight size={14} className="rotate-180" /> Back to courses</button><Header eyebrow={`${selected.section.toUpperCase()} · ${selected.level.toUpperCase()}`} title={selected.title} text={selected.description} /><div className="grid gap-4 lg:grid-cols-[1fr_290px]"><Card className="space-y-8 p-6 sm:p-8"><LessonBlock number="01" title="Clear explanation"><p>{selected.explanation}</p></LessonBlock><LessonBlock number="02" title="What this measures"><p>{selected.measures}</p></LessonBlock><LessonBlock number="03" title="Worked example"><div className="rounded-xl bg-[#f1f6f2] p-4">{selected.example}</div></LessonBlock><LessonBlock number="04" title="Step-by-step strategy"><ol className="space-y-3">{selected.strategy.map((item, index) => <li key={item} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#174f47] text-[10px] font-bold text-white">{index + 1}</span><span>{item}</span></li>)}</ol></LessonBlock><LessonBlock number="05" title="Common mistakes"><ul className="space-y-2">{selected.mistakes.map((item) => <li key={item} className="flex gap-2"><X size={15} className="mt-1 shrink-0 text-[#b66b43]" />{item}</li>)}</ul></LessonBlock><LessonBlock number="06" title="Guided exercise"><p>{selected.guidedExercise}</p>{primaryLink(practiceHref, <>Begin guided practice <ArrowRight size={14} /></>)}</LessonBlock><LessonBlock number="07" title="Independent exercise"><p>{selected.independentExercise}</p>{primaryLink(practiceHref, <>Practice independently <ArrowRight size={14} /></>)}</LessonBlock><LessonBlock number="08" title="Mastery check"><p>{selected.masteryCheck}</p>{primaryLink(practiceHref, <>Start mastery check <Target size={14} /></>)}</LessonBlock><LessonBlock number="09" title="Lesson summary"><p>{selected.summary}</p></LessonBlock></Card><aside className="space-y-4"><Card className="sticky top-24 p-5"><span className={`mb-4 grid h-10 w-10 place-items-center rounded-xl ${sectionClasses[selected.section]}`}><Icon size={19} /></span><p className="text-[9px] font-black tracking-widest text-[#87928f]">TIMING GUIDANCE</p><p className="text-xs leading-5 text-[#6f7d79]">{selected.timingAdvice}</p><div className="mt-4 flex items-center gap-2 border-t pt-4 text-xs font-bold"><Clock3 size={15} className="text-[#2b7a68]" />{selected.estimatedMinutes} minute lesson</div></Card></aside></div></>;
  }

  return <><Header eyebrow="COURSE LIBRARY" title="Learn the test deeply" text={`${lessonLibrary.length} courses with explanations, worked examples, strategies, exercises, and mastery checks.`} /><div className="mb-3 flex flex-wrap gap-2">{(["All", "Reading", "Listening", "Speaking", "Writing"] as const).map((item) => <button key={item} onClick={() => setSection(item)} aria-pressed={section === item} className={`rounded-full px-3 py-2 text-[10px] font-bold ${section === item ? "bg-[#174f47] text-white" : "border border-[#dfe4e1] bg-white text-[#64716d]"}`}>{item === "All" ? "All sections" : item}</button>)}</div><div className="mb-5 flex flex-wrap gap-2">{(["All levels", "Foundation", "Strategy", "Advanced"] as const).map((item) => <button key={item} onClick={() => setLevel(item)} aria-pressed={level === item} className={`rounded-full px-3 py-2 text-[10px] font-bold ${level === item ? "bg-[#e4f1eb] text-[#174f47]" : "border border-[#dfe4e1] bg-white text-[#64716d]"}`}>{item}</button>)}</div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map((lesson) => { const Icon = sectionIcons[lesson.section]; return <button key={lesson.slug} onClick={() => setSelectedSlug(lesson.slug)} className="rounded-2xl border border-[#e2e7e3] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md"><span className={`mb-5 grid h-10 w-10 place-items-center rounded-xl ${sectionClasses[lesson.section]}`}><Icon size={19} /></span><span className="mb-2 block text-[9px] font-black uppercase tracking-wider text-[#87928f]">{lesson.section} · {lesson.level}</span><strong className="block font-[family-name:var(--font-display)] text-base">{lesson.title}</strong><p className="mt-2 text-xs leading-5 text-[#6f7d79]">{lesson.description}</p><span className="mt-5 flex items-center justify-between text-[10px] font-bold text-[#52615d]"><span className="flex items-center gap-1"><Clock3 size={13} />{lesson.estimatedMinutes} min</span><span className="flex items-center gap-1 text-[#174f47]">Open course <ArrowRight size={13} /></span></span></button>; })}</div></>;
}
