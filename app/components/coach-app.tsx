"use client";

/* eslint-disable @next/next/no-html-link-for-pages, react-hooks/set-state-in-effect -- auth uses redirects; effects load server-owned state */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Brain,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Gauge,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  Menu,
  Mic2,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Square,
  Target,
  Trash2,
  TrendingUp,
  Volume2,
  X,
} from "lucide-react";
import type { SpeakingEvaluation, WritingEvaluation } from "@/lib/ai/schemas";
import { validateTarget } from "@/lib/scoring";
import { formatSkillLabel } from "@/lib/skill-labels";
import { elapsedSecondsSince, timerWarning } from "@/lib/timer";
import { LearnScreen, StudyPlanScreen } from "./learning-screens";

export type Screen =
  | "dashboard" | "plan" | "learn" | "practice" | "mocks" | "speaking"
  | "tutor" | "mistakes" | "progress" | "settings" | "onboarding" | "diagnostic";

type Props = { user: { displayName: string; email: string } | null; initialScreen: Screen };
type IconType = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
type PublicQuestion = {
  id: string; section: "Reading" | "Listening" | "Writing" | "Speaking"; taskType: string;
  difficulty: string; prompt: string; passage?: string; audioScript?: string; template?: string;
  chunks?: string[]; options?: Array<{ id: string; text: string }>; rubric?: string[];
  requiredPoints?: string[]; skills: string[]; estimatedSeconds: number;
};
type Prediction = {
  sections: Record<"reading" | "listening" | "speaking" | "writing", { score: number | null; confidence: [number, number] | null; evidenceCount: number }>;
  total: number | null; confidence: [number, number] | null; evidenceCount: number;
  drivers: Array<{ section: string; skill: string; mastery: number; attempts: number }>;
};
type ScorePayload = {
  prediction: Prediction | null;
  snapshots: Array<Record<string, string | number | null>>;
  accuracy: Array<{ task_type: string; attempts: number; accuracy: number }>;
};
type SavedState = {
  targetScore?: number; weeklyHours?: number; supportLanguage?: "english" | "english-portuguese";
  reducedMotion?: boolean; highContrastCharts?: boolean; extendedTimer?: boolean; largerText?: boolean;
};
type Mistake = {
  id: string; section: string; skill: string; original_prompt: string; student_response: string;
  correct_response: string; explanation: string; mastery_status: string; created_at: string;
};

const TOTAL_MAX = 120;
const SECTION_MAX = 30;
const nav: Array<{ id: Screen; label: string; icon: IconType }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "plan", label: "Study plan", icon: CalendarDays },
  { id: "learn", label: "Learn", icon: BookOpen },
  { id: "practice", label: "Practice", icon: Target },
  { id: "mocks", label: "Mock tests", icon: ClipboardCheck },
  { id: "speaking", label: "Speaking studio", icon: Mic2 },
  { id: "tutor", label: "AI tutor", icon: Sparkles },
  { id: "mistakes", label: "Mistake notebook", icon: ListChecks },
  { id: "progress", label: "Progress", icon: TrendingUp },
  { id: "settings", label: "Settings", icon: Settings },
];

const pathFor = (screen: Screen) => screen === "dashboard" ? "/" : `/${screen}`;
const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${Math.max(0, seconds % 60).toString().padStart(2, "0")}`;
const missingScoreMessage = (section: string) => section === "speaking"
  ? "Unavailable until speech feedback is configured."
  : `Complete scored ${section} work.`;
const json = async <T,>(response: Response): Promise<T> => {
  const body = await response.text();
  if (!body.trim()) return {} as T;
  try { return JSON.parse(body) as T; }
  catch { return {} as T; }
};

function Link({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={href} {...props} />;
}

export default function CoachApp({ user, initialScreen }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [targetScore, setTargetScore] = useState<number | null>(null);
  const [weeklyHours, setWeeklyHours] = useState(6);
  const [supportLanguage, setSupportLanguage] = useState<"english" | "english-portuguese">("english-portuguese");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highContrastCharts, setHighContrastCharts] = useState(false);
  const [extendedTimer, setExtendedTimer] = useState(false);
  const [largerText, setLargerText] = useState(false);
  const [scores, setScores] = useState<ScorePayload>({ prediction: null, snapshots: [], accuracy: [] });
  const [scoreLoading, setScoreLoading] = useState(Boolean(user));
  const [profileLoading, setProfileLoading] = useState(Boolean(user));
  const [scoreTtfbMs, setScoreTtfbMs] = useState<number | null>(null);
  const [showScoreTiming, setShowScoreTiming] = useState(false);

  const refreshScores = useCallback(async () => {
    if (!user) { setScoreLoading(false); return; }
    try {
      const response = await fetch("/api/scores", { cache: "no-store" });
      if (!response.ok) throw new Error("Progress could not be loaded.");
      const nextScores = await json<ScorePayload>(response);
      const timing = performance.getEntriesByName(response.url, "resource").at(-1) as PerformanceResourceTiming | undefined;
      if (timing) setScoreTtfbMs(Math.round(timing.responseStart - timing.startTime));
      setScores(nextScores);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Progress could not be loaded.");
    } finally { setScoreLoading(false); }
  }, [user]);

  useEffect(() => { void refreshScores(); }, [refreshScores]);
  useEffect(() => { setShowScoreTiming(new URLSearchParams(window.location.search).get("perf") === "scores"); }, []);
  useEffect(() => {
    if (!user) { setProfileLoading(false); return; }
    void (async () => {
      try {
        const response = await fetch("/api/profile", { cache: "no-store" });
        const data = await json<{ state?: SavedState | null; hasLearningEvidence?: boolean; error?: string }>(response);
        if (!response.ok) { setError(data.error ?? "Preferences could not be loaded."); return; }
        if (!data.state) {
          if (initialScreen === "dashboard" && !data.hasLearningEvidence) window.location.assign("/onboarding");
          return;
        }
        setTargetScore(typeof data.state.targetScore === "number" ? data.state.targetScore : null);
        if (typeof data.state.weeklyHours === "number") setWeeklyHours(data.state.weeklyHours);
        if (data.state.supportLanguage) setSupportLanguage(data.state.supportLanguage);
        setReducedMotion(Boolean(data.state.reducedMotion));
        setHighContrastCharts(Boolean(data.state.highContrastCharts));
        setExtendedTimer(Boolean(data.state.extendedTimer));
        setLargerText(Boolean(data.state.largerText));
      } catch { setError("Preferences could not be loaded."); }
      finally { setProfileLoading(false); }
    })();
  }, [initialScreen, user]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const content = initialScreen === "dashboard" ? (
    <Dashboard prediction={scores.prediction} loading={scoreLoading || profileLoading} target={targetScore} user={user} />
  ) : initialScreen === "plan" ? (
    <StudyPlanScreen signedIn={Boolean(user)} />
  ) : initialScreen === "learn" ? (
    <LearnScreen />
  ) : initialScreen === "practice" ? (
    <Practice signedIn={Boolean(user)} onProgress={refreshScores} setError={setError} />
  ) : initialScreen === "diagnostic" ? (
    <Diagnostic signedIn={Boolean(user)} onProgress={refreshScores} setError={setError} />
  ) : initialScreen === "mocks" ? (
    <MockTests signedIn={Boolean(user)} extendedTime={extendedTimer} setError={setError} />
  ) : initialScreen === "speaking" ? (
    <SpeakingStudio signedIn={Boolean(user)} onProgress={refreshScores} />
  ) : initialScreen === "mistakes" ? (
    <MistakeNotebook signedIn={Boolean(user)} />
  ) : initialScreen === "progress" ? (
    <Progress scores={scores} loading={scoreLoading} />
  ) : initialScreen === "settings" ? (
    <SettingsScreen user={user} target={targetScore} setTarget={setTargetScore} weeklyHours={weeklyHours} setWeeklyHours={setWeeklyHours}
      supportLanguage={supportLanguage} setSupportLanguage={setSupportLanguage} reducedMotion={reducedMotion} setReducedMotion={setReducedMotion}
      highContrastCharts={highContrastCharts} setHighContrastCharts={setHighContrastCharts} extendedTimer={extendedTimer} setExtendedTimer={setExtendedTimer}
      largerText={largerText} setLargerText={setLargerText} setToast={setToast} setError={setError} />
  ) : initialScreen === "onboarding" ? (
    <Onboarding target={targetScore} setTarget={setTargetScore} setError={setError} />
  ) : initialScreen === "tutor" ? (
    <Tutor target={targetScore} prediction={scores.prediction} />
  ) : (
    <Dashboard prediction={scores.prediction} loading={scoreLoading} target={targetScore} user={user} />
  );

  return (
    <main data-high-contrast-charts={highContrastCharts} className={`min-h-screen bg-[#f7f8f5] text-[#1f2b2a] ${reducedMotion ? "coach-reduced-motion" : ""} ${largerText ? "coach-large-text" : ""}`}>
      {showScoreTiming && <output data-testid="scores-ttfb" className="sr-only">Scores TTFB: {scoreTtfbMs === null ? "pending" : `${scoreTtfbMs} ms`}</output>}
      {toast && <div role="status" className="fixed right-5 top-5 z-[80] flex items-center gap-2 rounded-xl bg-[#174f47] px-4 py-3 text-sm font-semibold text-white shadow-xl"><CheckCircle2 size={17} />{toast}</div>}
      {error && <div role="alert" className="fixed bottom-5 right-5 z-[80] flex max-w-sm items-start gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-700 shadow-xl"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}<button onClick={() => setError("")} aria-label="Dismiss"><X size={15} /></button></div>}
      {mobileOpen && <button className="fixed inset-0 z-40 bg-black/30 lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[244px] flex-col border-r border-[#e2e7e3] bg-[#fbfcfa] px-5 py-6 transition-transform lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <Link href="/" className="mb-6 flex items-center gap-3 px-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#174f47] font-bold text-white">M</span><span className="grid leading-tight"><strong>Malu&apos;s</strong><small className="text-[11px] text-[#6f7d79]">TOEFL Coach</small></span></Link>
        <nav aria-label="Main navigation" className="space-y-1">{nav.map((item) => <NavItem key={item.id} item={item} active={initialScreen === item.id} />)}</nav>
        <div className="mt-auto rounded-xl border border-[#e2e7e3] bg-white p-3.5 text-[10px] text-[#6f7d79]">Your work is saved to your signed-in account.</div>
      </aside>
      <section className="min-h-screen lg:pl-[244px]">
        <header className="sticky top-0 z-30 flex h-[70px] items-center gap-3 border-b border-[#e2e7e3] bg-white/90 px-4 backdrop-blur-lg sm:px-7 lg:px-12">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 lg:hidden" aria-label="Open navigation"><Menu size={21} /></button>
          <span className="text-xs font-semibold text-[#6f7d79]">Unofficial TOEFL preparation</span>
          <div className="ml-auto flex items-center gap-2">{!user && <Link href="/signin-with-chatgpt?return_to=%2F" className="rounded-lg bg-[#174f47] px-3 py-2 text-xs font-bold text-white">Sign in to save</Link>}<Link href="/settings" className="grid h-9 w-9 place-items-center rounded-full bg-[#efe8dc] text-[10px] font-extrabold text-[#6e5038]" aria-label="Open profile">{user?.displayName.slice(0, 2).toUpperCase() ?? "MI"}</Link></div>
        </header>
        <div className="mx-auto w-full max-w-[1160px] px-4 py-7 sm:px-7 lg:px-10 lg:py-10">{content}</div>
      </section>
    </main>
  );
}

function NavItem({ item, active }: { item: { id: Screen; label: string; icon: IconType }; active: boolean }) {
  const Icon = item.icon;
  return <Link href={pathFor(item.id)} aria-current={active ? "page" : undefined} className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold ${active ? "bg-[#e4f1eb] text-[#174f47]" : "text-[#596662] hover:bg-[#eef2ee]"}`}><Icon size={17} />{item.label}</Link>;
}
function Header({ eyebrow, title, text, action }: { eyebrow: string; title: string; text: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-2 text-[10px] font-extrabold tracking-[.14em] text-[#87928f]">{eyebrow}</p><h1 className="mb-1 font-[family-name:var(--font-display)] text-3xl font-bold tracking-[-.04em] sm:text-4xl">{title}</h1><p className="mb-0 text-sm text-[#6f7d79]">{text}</p></div>{action}</div>;
}
function Card({ children, className = "" }: { children: ReactNode; className?: string }) { return <section className={`rounded-2xl border border-[#e2e7e3] bg-white ${className}`}>{children}</section>; }
function Button({ children, onClick, secondary = false, disabled = false }: { children: ReactNode; onClick?: () => void; secondary?: boolean; disabled?: boolean }) {
  return <button disabled={disabled} onClick={onClick} className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold disabled:cursor-not-allowed disabled:opacity-45 ${secondary ? "border border-[#d9dfdb] bg-white text-[#2d3a37]" : "bg-[#174f47] text-white shadow-[0_7px_18px_rgba(23,79,71,.15)]"}`}>{children}</button>;
}
function EmptyState({ signedIn = true }: { signedIn?: boolean }) {
  return <Card className="p-8 text-center"><Gauge className="mx-auto mb-3 text-[#2b7a68]" /><h2 className="text-lg font-bold">No estimate yet — take the diagnostic to set your baseline</h2><p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-[#6f7d79]">{signedIn ? "Scores and confidence ranges appear only after your own responses have been saved." : "Sign in first so your answers and baseline can be stored securely."}</p><Link href={signedIn ? "/diagnostic" : "/signin-with-chatgpt?return_to=%2Fdiagnostic"} className="mt-4 inline-flex rounded-xl bg-[#174f47] px-4 py-3 text-xs font-bold text-white">{signedIn ? "Take the diagnostic" : "Sign in"}<ArrowRight className="ml-2" size={14} /></Link></Card>;
}

function Dashboard({ prediction, loading, target, user }: { prediction: Prediction | null; loading: boolean; target: number | null; user: Props["user"] }) {
  const sections = prediction ? Object.entries(prediction.sections) : [];
  const hasTotal = prediction?.total !== null && prediction?.total !== undefined && prediction.confidence !== null;
  return <><Header eyebrow="YOUR COACH" title={`Good morning${user?.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}.`} text="Every estimate below is computed from your saved work." action={<Link href="/practice" className="rounded-xl bg-[#174f47] px-4 py-3 text-xs font-bold text-white">Continue studying <ArrowRight className="inline" size={14} /></Link>} />
    {loading ? <Card className="p-8 text-sm text-[#6f7d79]">Loading your learning evidence…</Card> : !prediction ? <EmptyState signedIn={Boolean(user)} /> : <>
      <Card className="flex flex-col justify-between gap-6 bg-[linear-gradient(115deg,#f1f7f2,#fbfdfb_58%,#f4f1e9)] p-6 sm:flex-row sm:items-center sm:p-8">
        <div><p className="text-[9px] font-black tracking-widest text-[#87928f]">CURRENT PREDICTION</p>{hasTotal ? <><strong className="font-[family-name:var(--font-display)] text-5xl">{prediction.total}<small className="text-sm text-[#6f7d79]">/{TOTAL_MAX}</small></strong><p className="mt-2 text-xs font-bold text-[#2b7a68]">Confidence range: {prediction.confidence![0]}–{prediction.confidence![1]}</p></> : <><strong className="font-[family-name:var(--font-display)] text-5xl">—</strong><p className="mt-2 text-xs font-bold text-[#2b7a68]">A total appears after every section has scored evidence.</p></>}<p className="text-[9px] text-[#87928f]">Unofficial estimate · Not produced, reviewed, or endorsed by ETS</p></div>
        <div className="rounded-xl border border-[#dce2de] bg-white/60 p-5"><span className="text-xs text-[#6f7d79]">Target</span><strong className="block text-2xl">{target ?? "Not set"}{target !== null && <small className="text-xs text-[#6f7d79]">/{TOTAL_MAX}</small>}</strong><span className="text-[10px] text-[#6f7d79]">Based on {prediction.evidenceCount} scored evidence points</span></div>
      </Card>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">{sections.map(([name, item]) => <Card key={name} className="p-4"><span className="text-[11px] font-bold capitalize text-[#596662]">{name}</span><strong className="my-2 block text-2xl">{item.score ?? "—"}{item.score !== null && <small className="text-[10px] text-[#87928f]">/{SECTION_MAX}</small>}</strong><p className="m-0 text-[9px] text-[#6f7d79]">{item.confidence ? `Range ${item.confidence[0]}–${item.confidence[1]} · ${item.evidenceCount} items` : missingScoreMessage(name)}</p></Card>)}</div>
      <Card className="mt-4 p-6"><h2 className="text-lg font-bold">What to work on next</h2>{prediction.drivers.length ? <div className="mt-4 grid gap-3 sm:grid-cols-3">{prediction.drivers.slice(0, 3).map((driver) => <div key={`${driver.section}-${driver.skill}`} className="rounded-xl bg-[#f6f7f4] p-4"><span className="text-[9px] uppercase text-[#87928f]">{driver.section}</span><strong className="block text-sm">{formatSkillLabel(driver.skill)}</strong><small className="text-[#6f7d79]">Mastery {Math.round(driver.mastery * 100)}% from {driver.attempts} attempts</small></div>)}</div> : <p className="text-xs text-[#6f7d79]">Complete more skill-tagged practice to reveal specific priorities.</p>}</Card>
    </>}
  </>;
}

function Practice({ signedIn, onProgress, setError }: { signedIn: boolean; onProgress: () => Promise<void>; setError: (value: string) => void }) {
  const [question, setQuestion] = useState<PublicQuestion | null>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [result, setResult] = useState<{ isCorrect: boolean | null; explanation: string; distractorExplanation?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [writing, setWriting] = useState("");
  const [writingQuestion, setWritingQuestion] = useState<PublicQuestion | null>(null);
  const [writingEvaluation, setWritingEvaluation] = useState<WritingEvaluation | null>(null);
  const [writingStatus, setWritingStatus] = useState("");
  const [writingSubmitted, setWritingSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [writingLoading, setWritingLoading] = useState(true);
  const [writingBusy, setWritingBusy] = useState(false);
  const startedAt = useRef(0);
  const writingStartedAt = useRef(0);
  const load = useCallback(async () => {
    if (!signedIn) { setLoading(false); return; }
    setLoading(true); setChoice(null); setResult(null); startedAt.current = Date.now();
    try {
      const response = await fetch("/api/questions?mode=practice", { cache: "no-store" });
      const data = await json<{ question?: PublicQuestion; error?: string }>(response);
      if (!response.ok || !data.question) { setQuestion(null); setError(data.error ?? "Practice question could not be loaded."); }
      else setQuestion(data.question);
    } catch { setQuestion(null); setError("Practice question could not be loaded."); }
    finally { setLoading(false); }
  }, [setError, signedIn]);
  const loadWriting = useCallback(async () => {
    if (!signedIn) { setWritingLoading(false); return; }
    setWritingLoading(true);
    try {
      const response = await fetch(`/api/questions?mode=practice&taskType=${encodeURIComponent("Write an Email")}`, { cache: "no-store" });
      const data = await json<{ question?: PublicQuestion; error?: string }>(response);
      if (!response.ok || !data.question) { setWritingQuestion(null); setError(data.error ?? "Writing prompt could not be loaded."); return; }
      setWritingQuestion(data.question); setWriting(""); setWritingEvaluation(null); setWritingStatus(""); setWritingSubmitted(false); writingStartedAt.current = Date.now();
    } catch { setWritingQuestion(null); setError("Writing prompt could not be loaded."); }
    finally { setWritingLoading(false); }
  }, [setError, signedIn]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadWriting(); }, [loadWriting]);
  const submit = async () => {
    if (!question || !choice) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/responses", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: question.id, answer: choice, timeSpentSeconds: Math.round((Date.now() - startedAt.current) / 1000) }) });
      const data = await json<{ isCorrect: boolean | null; explanation: string; distractorExplanation?: string; error?: string }>(response);
      if (!response.ok) { setError(data.error ?? "Answer could not be saved."); return; }
      setResult(data); await onProgress();
    } catch { setError("Answer could not be saved."); }
    finally { setSubmitting(false); }
  };
  const submitWriting = async () => {
    if (!writingQuestion) return;
    if (writing.trim().split(/\s+/).length < 20) { setError("Write at least 20 words before requesting feedback."); return; }
    setWritingBusy(true); setWritingStatus("Saving response…"); setWritingEvaluation(null); let responseSaved = false;
    try {
      const saved = await fetch("/api/responses", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: writingQuestion.id, answer: writing, timeSpentSeconds: Math.round((Date.now() - writingStartedAt.current) / 1000) }) });
      const savedData = await json<{ id?: string; error?: string }>(saved);
      if (!saved.ok || !savedData.id) { setError(savedData.error ?? "Writing could not be saved."); setWritingStatus(""); return; }
      responseSaved = true; setWritingSubmitted(true);
      setWritingStatus("Evaluating…");
      const response = await fetch("/api/evaluate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "writing", response: writing, taskType: writingQuestion.taskType, prompt: writingQuestion.prompt, responseId: savedData.id }) });
      const data = await json<{ evaluation?: WritingEvaluation; error?: string }>(response);
      if (!response.ok || !data.evaluation) { setError(data.error ?? "AI evaluation is unavailable."); setWritingStatus("Response saved · feedback unavailable"); return; }
      setWritingEvaluation(data.evaluation); setWritingStatus("Feedback ready"); await onProgress();
    } catch { setError(responseSaved ? "AI evaluation is unavailable." : "Writing could not be saved."); setWritingStatus(responseSaved ? "Response saved · feedback unavailable" : ""); }
    finally { setWritingBusy(false); }
  };
  if (!signedIn) return <EmptyState signedIn={false} />;
  return <><Header eyebrow="ADAPTIVE PRACTICE" title="Targeted skill practice" text="Each answer is scored on the server and added to your mastery record." />
    {loading ? <Card className="p-8 text-sm text-[#6f7d79]">Selecting your next question…</Card> : question && <Card className="p-5 sm:p-8"><div className="mb-4 flex justify-between text-[10px] font-bold text-[#6f7d79]"><span>{question.section.toUpperCase()} · {question.taskType}</span><span>{question.difficulty}</span></div>{question.passage && <div className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7 whitespace-pre-line">{question.passage}</div>}{question.audioScript && <div className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7 whitespace-pre-line">{question.audioScript}</div>}<h2 className="my-5 text-lg font-bold">{question.prompt}</h2><div className="space-y-2">{question.options?.map((option) => <button key={option.id} disabled={Boolean(result)} onClick={() => setChoice(option.id)} className={`flex w-full gap-3 rounded-xl border p-4 text-left text-xs ${choice === option.id ? "border-[#5b8e7e] bg-[#f0f7f3]" : "border-[#e1e6e3]"}`}><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[10px] font-bold">{option.id.toUpperCase()}</span>{option.text}{result?.isCorrect && choice === option.id && <Check className="ml-auto text-emerald-700" size={16} />}</button>)}</div>{!result ? <div className="mt-6 flex justify-end"><Button disabled={!choice || submitting} onClick={submit}>{submitting ? "Saving…" : "Submit answer"}</Button></div> : <div className={`mt-6 rounded-xl border p-4 ${result.isCorrect ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}><strong>{result.isCorrect ? "Correct" : "Review this distinction"}</strong><p className="mt-2 text-xs leading-5">{result.distractorExplanation ?? result.explanation}</p><p className="text-[10px] text-[#6f7d79]">Raw accuracy: {result.isCorrect ? "100%" : "0%"} · this is not a TOEFL score.</p><Button onClick={() => void load()}>Next adaptive question <ArrowRight size={13} /></Button></div>}</Card>}
    {writingQuestion ? <Card className="mt-4 p-5 sm:p-8"><p className="text-[9px] font-black tracking-widest text-[#87928f]">WRITING PRACTICE · EMAIL</p><h2 className="text-lg font-bold">{writingQuestion.prompt}</h2>{writingQuestion.requiredPoints?.length && <ul className="text-xs text-[#6f7d79]">{writingQuestion.requiredPoints.map((point) => <li key={point}>{point}</li>)}</ul>}<textarea disabled={writingSubmitted} value={writing} onChange={(event) => setWriting(event.target.value)} className="mt-4 min-h-44 w-full rounded-xl border border-[#dfe4e1] bg-[#fbfcfa] p-4 text-sm disabled:opacity-70" placeholder="Dear Professor…" /><div className="mt-3 flex items-center justify-between gap-3 text-[10px] text-[#6f7d79]"><span>{writingStatus}</span>{writingSubmitted ? <Button secondary disabled={writingBusy} onClick={() => void loadWriting()}>Next writing prompt <ArrowRight size={13} /></Button> : <Button disabled={writingBusy} onClick={submitWriting}>Save and request feedback</Button>}</div>{writingEvaluation && <WritingFeedback evaluation={writingEvaluation} />}</Card> : writingLoading ? <Card className="mt-4 p-8 text-sm text-[#6f7d79]">Selecting a writing prompt…</Card> : null}
  </>;
}

function WritingFeedback({ evaluation }: { evaluation: WritingEvaluation }) {
  return <div className="mt-5 rounded-xl border border-[#d8e4de] bg-[#f5f8f6] p-5"><strong className="text-3xl">{evaluation.estimatedSectionScore}<small className="text-xs text-[#6f7d79]">/{SECTION_MAX}</small></strong><span className="ml-3 text-[10px] text-[#6f7d79]">Range {evaluation.confidenceRange.minimum}–{evaluation.confidenceRange.maximum}</span><h3 className="mt-4 text-sm font-bold">Evidence-backed revision</h3>{evaluation.sentenceCorrections.map((item) => <p key={item.original} className="text-xs"><q>{item.original}</q> → {item.corrected}</p>)}<p className="text-xs leading-5">{evaluation.revisedVersion}</p><p className="text-[9px] text-[#87928f]">{evaluation.disclaimer}</p></div>;
}

function Diagnostic({ signedIn, onProgress, setError }: { signedIn: boolean; onProgress: () => Promise<void>; setError: (value: string) => void }) {
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [attemptId, setAttemptId] = useState("");
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [started, setStarted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ prediction: Prediction; priorities: Array<Record<string, unknown>>; strengths: Array<Record<string, unknown>> } | null>(null);
  const startedAt = useRef(0);
  const loadQuestions = useCallback(async () => {
    const response = await fetch("/api/questions?mode=diagnostic", { cache: "no-store" });
    const data = await json<{ blueprint?: { id: string }; questions?: PublicQuestion[]; error?: string }>(response);
    if (!response.ok || !data.blueprint?.id || !data.questions) throw new Error(data.error ?? "Diagnostic questions could not be loaded.");
    setQuestions(data.questions); return { blueprintId: data.blueprint.id, questions: data.questions };
  }, []);
  useEffect(() => {
    if (!signedIn) return;
    void (async () => {
      try {
        const activeResponse = await fetch("/api/tests", { cache: "no-store" });
        const activeData = await json<{ attempt?: Record<string, unknown> | null }>(activeResponse);
        if (!activeData.attempt) return;
        const bank = await loadQuestions();
        const blueprint = String(activeData.attempt.blueprint_id ?? activeData.attempt.blueprintId ?? "");
        if (blueprint !== bank.blueprintId) return;
        const id = String(activeData.attempt.id); setAttemptId(id); setStarted(true); startedAt.current = Date.now();
        const savedResponse = await fetch(`/api/responses?attemptId=${encodeURIComponent(id)}`, { cache: "no-store" });
        const saved = await json<{ responses?: Array<{ question_id: string }> }>(savedResponse);
        const answered = new Set(saved.responses?.map((item) => item.question_id) ?? []);
        setIndex(Math.min(bank.questions.findIndex((item) => !answered.has(item.id)) < 0 ? bank.questions.length - 1 : bank.questions.findIndex((item) => !answered.has(item.id)), bank.questions.length - 1));
      } catch (reason) { setError(reason instanceof Error ? reason.message : "Diagnostic could not resume."); }
    })();
  }, [loadQuestions, setError, signedIn]);
  const begin = async () => {
    if (!signedIn) { window.location.assign("/signin-with-chatgpt?return_to=%2Fdiagnostic"); return; }
    try {
      const bank = await loadQuestions();
      const response = await fetch("/api/tests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "start", blueprintId: bank.blueprintId, strict: false }) });
      const data = await json<{ attempt?: { id: string }; error?: string }>(response);
      if (!response.ok || !data.attempt) throw new Error(data.error ?? "Diagnostic could not start.");
      setQuestions(bank.questions); setAttemptId(data.attempt.id); setIndex(0); setStarted(true); startedAt.current = Date.now();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Diagnostic could not start."); }
  };
  const saveAndContinue = async () => {
    const question = questions[index]; if (!question || !answer.trim()) return;
    setSaving(true);
    try {
      const response = await fetch("/api/responses", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: question.id, answer, attemptId, timeSpentSeconds: elapsedSecondsSince(startedAt.current) }) });
      const data = await json<{ error?: string }>(response); if (!response.ok) throw new Error(data.error ?? "Response could not be saved.");
      if (index < questions.length - 1) { setIndex(index + 1); setAnswer(""); startedAt.current = Date.now(); }
      else {
        const finish = await fetch("/api/diagnostic", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ attemptId }) });
        const finished = await json<typeof result & { error?: string }>(finish); if (!finish.ok || !finished?.prediction) throw new Error(finished?.error ?? "Diagnostic could not be completed.");
        setResult(finished); await onProgress();
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Response could not be saved."); }
    finally { setSaving(false); }
  };
  if (!signedIn) return <EmptyState signedIn={false} />;
  if (result) return <DiagnosticResult result={result} />;
  if (!started) return <><Header eyebrow="INITIAL ASSESSMENT" title="Find your true starting point" text="A focused sample across all four sections. Each completed response is saved." /><Card className="p-6 sm:p-8"><div className="grid gap-3 sm:grid-cols-2">{[["Reading", "Evidence and inference"], ["Listening", "Purpose and detail"], ["Writing", "Task completion and language"], ["Speaking", "Recorded response"]].map(([name, detail]) => <div key={name} className="rounded-xl border border-[#e2e7e3] p-4"><strong>{name}</strong><p className="m-0 text-[10px] text-[#6f7d79]">{detail}</p></div>)}</div><p className="my-5 text-xs text-[#6f7d79]">Use headphones and a microphone. Results come only from your submitted responses.</p><Button onClick={begin}>Begin diagnostic <ArrowRight size={14} /></Button></Card></>;
  const current = questions[index]; if (!current) return <Card className="p-8">Loading diagnostic…</Card>;
  return <><Header eyebrow={`DIAGNOSTIC · ${current.section.toUpperCase()}`} title={current.taskType} text={`Item ${index + 1} of ${questions.length} · completed responses are saved to your account.`} /><Card className="p-6 sm:p-8"><div className="mb-5 h-1.5 rounded-full bg-[#e8ece9]"><div className="h-full rounded-full bg-[#2b7a68]" style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>{current.passage && <div className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7 whitespace-pre-line">{current.passage}</div>}{current.audioScript && current.section !== "Speaking" && <div className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7 whitespace-pre-line">{current.audioScript}</div>}<h2 className="my-5 text-lg font-bold">{current.prompt}</h2>{current.options ? <div className="space-y-2">{current.options.map((option) => <label key={option.id} className={`flex gap-3 rounded-xl border p-4 text-xs ${answer === option.id ? "border-[#5b8e7e] bg-[#f0f7f3]" : "border-[#e2e7e3]"}`}><input type="radio" name={`diagnostic-${current.id}`} checked={answer === option.id} onChange={() => setAnswer(option.id)} />{option.text}</label>)}</div> : current.taskType === "Build a Sentence" && current.chunks ? <SentenceBuilder key={current.id} chunks={current.chunks} onChange={setAnswer} /> : current.section === "Speaking" ? <DiagnosticRecorder prompt={current.audioScript ?? current.prompt} onCaptured={() => setAnswer("recording-captured")} captured={Boolean(answer)} /> : <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} className="min-h-40 w-full rounded-xl border border-[#dfe4e1] p-4 text-sm" placeholder="Write your response…" />}<div className="mt-6 flex justify-end"><Button disabled={!answer.trim() || saving} onClick={saveAndContinue}>{saving ? "Saving…" : index === questions.length - 1 ? "Finish diagnostic" : "Save and continue"}<ArrowRight size={14} /></Button></div></Card></>;
}

function SentenceBuilder({ chunks, onChange }: { chunks: string[]; onChange: (value: string) => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  const update = (next: string[]) => { setSelected(next); onChange(next.join(" ")); };
  return <div><p className="text-xs text-[#6f7d79]">Select the chunks in sentence order. Select a chosen chunk to put it back.</p><div className="min-h-20 rounded-xl border border-[#dfe4e1] bg-[#fbfcfa] p-3">{selected.length ? selected.map((chunk, index) => <button key={chunk} type="button" onClick={() => update(selected.filter((_, selectedIndex) => selectedIndex !== index))} className="mr-2 mb-2 rounded-lg bg-[#e4f1eb] px-3 py-2 text-left text-xs font-semibold text-[#174f47]">{chunk}</button>) : <span className="text-xs text-[#87928f]">Your sentence will appear here.</span>}</div><div className="mt-3 flex flex-wrap gap-2">{chunks.filter((chunk) => !selected.includes(chunk)).map((chunk) => <button key={chunk} type="button" onClick={() => update([...selected, chunk])} className="rounded-lg border border-[#dfe4e1] bg-white px-3 py-2 text-left text-xs">{chunk}</button>)}</div></div>;
}

function DiagnosticRecorder({ prompt, onCaptured, captured }: { prompt: string; onCaptured: () => void; captured: boolean }) {
  const [state, setState] = useState<"idle" | "recording" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const recorder = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]); const stream = useRef<MediaStream | null>(null);
  const play = async () => {
    try {
      const response = await fetch("/api/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: prompt }) });
      if (!response.ok) { const data = await json<{ error?: string }>(response); setMessage(data.error ?? "Task audio is unavailable."); return; }
      const audio = new Audio(URL.createObjectURL(await response.blob())); await audio.play();
    } catch { setMessage("Task audio is unavailable."); }
  };
  const start = async () => { try { stream.current = await navigator.mediaDevices.getUserMedia({ audio: true }); chunks.current = []; const next = new MediaRecorder(stream.current); recorder.current = next; next.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); }; next.onstop = () => { const blob = new Blob(chunks.current, { type: next.mimeType || "audio/webm" }); stream.current?.getTracks().forEach((track) => track.stop()); if (blob.size < 500) { setState("error"); setMessage("The recording appears silent or too short. Try again."); return; } setState("done"); onCaptured(); }; next.start(250); setState("recording"); setMessage(""); } catch { setState("error"); setMessage("Microphone permission was denied or recording could not start."); } };
  const stop = () => recorder.current?.state === "recording" && recorder.current.stop();
  return <div className="rounded-xl border border-[#dfe4e1] p-5"><p className="text-xs text-[#6f7d79]">Listen to the task, then record your answer. A transcript is never fabricated when speech-to-text is unavailable.</p><div className="flex flex-wrap gap-2"><Button secondary onClick={() => void play()}><Volume2 size={14} /> Play prompt</Button>{state === "recording" ? <Button onClick={stop}><Square size={14} /> Stop</Button> : <Button onClick={() => void start()}><Mic2 size={14} /> {captured ? "Record again" : "Record response"}</Button>}</div>{captured && <p className="mt-3 text-xs font-bold text-[#2b7a68]">Recording captured.</p>}{message && <p className="mt-3 text-xs text-red-700">{message}</p>}</div>;
}

function DiagnosticResult({ result }: { result: { prediction: Prediction; priorities: Array<Record<string, unknown>>; strengths: Array<Record<string, unknown>> } }) {
  const hasTotal = result.prediction.total !== null && result.prediction.confidence !== null;
  return <><Header eyebrow="DIAGNOSTIC COMPLETE" title={hasTotal ? "Your baseline is ready" : "Your scored evidence is saved"} text={hasTotal ? "The dashboard reads this same persisted prediction." : "Unscored sections stay unavailable instead of being counted as zero."} /><Card className="p-6 sm:p-8"><div className="rounded-2xl bg-[#eff6f2] p-6 text-center"><span className="text-[9px] font-black tracking-widest text-[#648078]">ESTIMATED TOTAL</span>{hasTotal ? <><strong className="my-2 block text-5xl">{result.prediction.total}<small className="text-sm text-[#6f7d79]">/{TOTAL_MAX}</small></strong><span className="text-xs text-[#2b7a68]">Range {result.prediction.confidence![0]}–{result.prediction.confidence![1]}</span></> : <><strong className="my-2 block text-5xl">—</strong><span className="text-xs text-[#2b7a68]">A total needs scored evidence from all four sections.</span></>}</div><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{Object.entries(result.prediction.sections).map(([name, section]) => <div key={name} className="rounded-xl border border-[#e2e7e3] p-3"><span className="text-[9px] capitalize text-[#6f7d79]">{name}</span><strong className="block text-xl">{section.score === null ? "—" : `${section.score}/${SECTION_MAX}`}</strong><small className="text-[#87928f]">{section.score === null ? missingScoreMessage(name) : `${section.evidenceCount} evidence points`}</small></div>)}</div><div className="mt-6 grid gap-4 sm:grid-cols-2"><SkillList title="Strongest abilities" rows={result.strengths} /><SkillList title="Top priorities" rows={result.priorities} /></div><Link href="/" className="mt-6 inline-flex rounded-xl bg-[#174f47] px-4 py-3 text-xs font-bold text-white">Open dashboard <ArrowRight className="ml-2" size={14} /></Link><p className="mt-5 text-[9px] text-[#87928f]">Unofficial estimate · Not produced, reviewed, or endorsed by ETS</p></Card></>;
}
function SkillList({ title, rows }: { title: string; rows: Array<Record<string, unknown>> }) { return <div><h3 className="text-sm font-bold">{title}</h3>{rows.length ? <ul className="space-y-2 text-xs text-[#596662]">{rows.map((row) => <li key={`${row.section}-${row.skill}`}>{String(row.section)} · {String(row.skill).replaceAll("_", " ")}</li>)}</ul> : <p className="text-xs text-[#6f7d79]">Complete more scored items to identify this reliably.</p>}</div>; }

function MockTests({ signedIn, extendedTime, setError }: { signedIn: boolean; extendedTime: boolean; setError: (value: string) => void }) {
  const [attempt, setAttempt] = useState<{ id: string; expiresAt: string; runtimeState: Record<string, unknown> } | null>(null);
  const [seconds, setSeconds] = useState(0); const [answer, setAnswer] = useState("");
  const [question, setQuestion] = useState<PublicQuestion | null>(null); const [questionIndex, setQuestionIndex] = useState(0); const [questionTotal, setQuestionTotal] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({}); const [saving, setSaving] = useState(false);
  const [questionLoading, setQuestionLoading] = useState(false);
  const loadQuestion = useCallback(async (attemptId: string, savedAnswers: Record<string, string>) => {
    setQuestionLoading(true);
    try {
      const response = await fetch(`/api/questions?mode=test&attemptId=${encodeURIComponent(attemptId)}`, { cache: "no-store" });
      const data = await json<{ question?: PublicQuestion | null; index?: number; total?: number; error?: string }>(response);
      if (!response.ok || !data.question) { setQuestion(null); setError(data.error ?? "The next test item could not be loaded."); return; }
      setQuestion(data.question); setQuestionIndex(data.index ?? 0); setQuestionTotal(data.total ?? 0); setAnswer(savedAnswers[data.question.id] ?? "");
    } catch { setQuestion(null); setError("The next test item could not be loaded."); }
    finally { setQuestionLoading(false); }
  }, [setError]);
  useEffect(() => { if (!signedIn) return; void (async () => { try { const response = await fetch("/api/tests", { cache: "no-store" }); const data = await json<{ attempt?: Record<string, unknown> | null; error?: string }>(response); if (!response.ok) { setError(data.error ?? "Saved test progress could not be loaded."); return; } const blueprint = String(data.attempt?.blueprint_id ?? ""); if (data.attempt && !blueprint.includes("diagnostic")) { const runtime = (data.attempt.runtime_state as Record<string, unknown>) ?? {}; const savedAnswers = (runtime.answers as Record<string, string>) ?? {}; const restored = { id: String(data.attempt.id), expiresAt: String(data.attempt.expires_at), runtimeState: runtime }; setAnswers(savedAnswers); setAttempt(restored); await loadQuestion(restored.id, savedAnswers); } } catch { setError("Saved test progress could not be loaded."); } })(); }, [loadQuestion, setError, signedIn]);
  useEffect(() => { if (!attempt) return; const update = () => setSeconds(Math.max(0, Math.ceil((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000))); update(); const timer = window.setInterval(update, 1000); return () => window.clearInterval(timer); }, [attempt]);
  useEffect(() => { if (!attempt || !question) return; const timer = window.setInterval(() => { const nextAnswers = { ...answers, [question.id]: answer }; void (async () => { try { const response = await fetch("/api/tests", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ attemptId: attempt.id, runtimeState: { questionIndex, answers: nextAnswers } }) }); if (!response.ok) { const data = await json<{ error?: string }>(response); setError(data.error ?? "Test progress could not be autosaved."); } } catch { setError("Test progress could not be autosaved."); } })(); }, 5000); return () => window.clearInterval(timer); }, [answer, answers, attempt, question, questionIndex, setError]);
  const start = async (blueprintId: string) => { if (!signedIn) { window.location.assign(`/signin-with-chatgpt?return_to=${encodeURIComponent("/mocks")}`); return; } setSaving(true); try { const response = await fetch("/api/tests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "start", blueprintId, strict: true }) }); const data = await json<{ attempt?: { id: string; expiresAt: string; runtimeState: Record<string, unknown> }; error?: string }>(response); if (!response.ok || !data.attempt) { setError(data.error ?? "Test could not start."); return; } setAnswers({}); setAttempt(data.attempt); setAnswer(""); await loadQuestion(data.attempt.id, {}); } catch { setError("Test could not start."); } finally { setSaving(false); } };
  const submit = async () => { if (!attempt) return; try { const response = await fetch("/api/tests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "submit", attemptId: attempt.id }) }); const data = await json<{ error?: string }>(response); if (!response.ok) { setError(data.error ?? "Test could not be submitted."); return; } setAttempt(null); setQuestion(null); setSeconds(0); setAnswer(""); setAnswers({}); } catch { setError("Test could not be submitted."); } };
  const saveAndAdvance = async () => {
    if (!attempt || !question || !answer.trim()) return; setSaving(true); setError("");
    try {
      const saved = await fetch("/api/responses", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: question.id, answer, attemptId: attempt.id, timeSpentSeconds: 0 }) });
      const savedData = await json<{ error?: string }>(saved); if (!saved.ok) { setError(savedData.error ?? "This answer could not be saved."); return; }
      const nextAnswers = { ...answers, [question.id]: answer }; setAnswers(nextAnswers);
      if (questionIndex + 1 >= questionTotal) { await submit(); return; }
      const autosave = await fetch("/api/tests", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ attemptId: attempt.id, runtimeState: { questionIndex: questionIndex + 1, answers: nextAnswers } }) });
      const autosaveData = await json<{ error?: string }>(autosave); if (!autosave.ok) { setError(autosaveData.error ?? "Progress could not be advanced."); return; }
      await loadQuestion(attempt.id, nextAnswers);
    } catch { setError("This answer could not be saved."); }
    finally { setSaving(false); }
  };
  if (attempt) { const warning = timerWarning(seconds); return <><Header eyebrow="STRICT SIMULATION" title="Server-timed simulation" text="Every item comes from the selected test blueprint. The deadline continues through refreshes and client clock changes." action={<div className={`rounded-xl px-4 py-3 font-mono text-lg font-bold text-white ${warning === "expired" || warning === "one-minute" ? "bg-red-700" : "bg-[#202d2a]"}`}>{formatTime(seconds)}</div>} /><Card className="mx-auto max-w-3xl p-6 sm:p-9"><div className="mb-5 flex items-center justify-between gap-3 text-xs font-bold text-red-700"><span className="flex items-center gap-2"><LockKeyhole size={16} /> Tutor and explanations are locked by the server.</span><span className="text-[#6f7d79]">Item {questionIndex + 1} of {questionTotal || "…"}</span></div>{question ? <>{question.passage && <div className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7 whitespace-pre-line">{question.passage}</div>}{question.audioScript && <div className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7 whitespace-pre-line">{question.audioScript}</div>}{question.chunks && <div className="rounded-xl bg-[#f6f7f4] p-5 text-xs">{question.chunks.join(" ")}</div>}<h2 className="my-5 text-lg font-bold">{question.prompt}</h2>{question.options ? question.options.map((option) => <label key={option.id} className={`mb-2 flex gap-3 rounded-xl border p-4 text-xs ${answer === option.id ? "border-[#5b8e7e] bg-[#f0f7f3]" : "border-[#e2e7e3]"}`}><input type="radio" checked={answer === option.id} onChange={() => setAnswer(option.id)} />{option.text}</label>) : <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} className="min-h-40 w-full rounded-xl border border-[#dfe4e1] p-4 text-sm" placeholder="Enter your response…" />}</> : <p className="text-xs text-[#6f7d79]">{questionLoading ? "Loading the next blueprint item…" : "The next item is unavailable. Try again or return to Mock tests."}</p>}<div className="mt-6 flex items-center justify-between"><span className="text-[10px] text-[#6f7d79]">Autosaves every 5 seconds</span><Button disabled={!question || !answer.trim() || saving || seconds === 0} onClick={() => void saveAndAdvance()}>{saving ? "Saving…" : questionIndex + 1 >= questionTotal ? "Save and submit" : "Save and continue"}</Button></div></Card></>; }
  const tests = [{ title: "Daily mini-test", id: "toefl-ibt-2026-mini-v1", detail: "Focused mixed-skill check" }, { title: "Half-length simulation", id: "toefl-ibt-2026-half-v1", detail: "All four sections" }, { title: "Full simulation A", id: "toefl-ibt-2026-full-v1", detail: "Strict conditions · item pool A" }, { title: "Full simulation B", id: "toefl-ibt-2026-full-b-v1", detail: "Strict conditions · distinct item pool B" }];
  return <><Header eyebrow="TEST SIMULATOR" title="Practice under pressure" text="The server owns deadlines, autosave state, and strict-mode permissions." /><div className="grid gap-4 lg:grid-cols-2">{tests.map((test) => <Card key={test.id} className="p-6"><ShieldCheck className="mb-4 text-[#2b7a68]" /><h2 className="text-lg font-bold">{test.title}</h2><p className="text-xs text-[#6f7d79]">{test.detail}{extendedTime ? " · accommodation applied by saved settings" : ""}</p><Button disabled={saving} onClick={() => void start(test.id)}><Play size={13} /> {saving ? "Starting…" : "Start strict mode"}</Button></Card>)}</div></>;
}

function SpeakingStudio({ signedIn, onProgress }: { signedIn: boolean; onProgress: () => Promise<void> }) {
  const [speakingQuestion, setSpeakingQuestion] = useState<PublicQuestion | null>(null);
  const [consent, setConsent] = useState(false); const [trainingConsent, setTrainingConsent] = useState(false);
  const [micState, setMicState] = useState<"idle" | "ready" | "recording" | "recorded" | "error">("idle");
  const [message, setMessage] = useState(""); const [level, setLevel] = useState(0); const [elapsed, setElapsed] = useState(0);
  const [audioUrl, setAudioUrl] = useState(""); const [transcript, setTranscript] = useState("");
  const [words, setWords] = useState<Array<{ word: string; start?: number; end?: number }>>([]); const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null); const [evaluating, setEvaluating] = useState(false);
  const [speakingSubmitted, setSpeakingSubmitted] = useState(false);
  const [promptLoading, setPromptLoading] = useState(true); const [transcribing, setTranscribing] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]); const timer = useRef<number | null>(null); const startedAt = useRef(0);
  const loadSpeaking = useCallback(async () => {
    if (!signedIn) { setPromptLoading(false); return; }
    setPromptLoading(true);
    try {
      const response = await fetch(`/api/questions?mode=practice&taskType=${encodeURIComponent("Listen and Repeat")}`, { cache: "no-store" });
      const data = await json<{ question?: PublicQuestion; error?: string }>(response);
      if (!response.ok || !data.question?.audioScript) { setSpeakingQuestion(null); setMessage(data.error ?? "Speaking prompt could not be loaded."); return; }
      setSpeakingQuestion(data.question); setMicState("idle"); setMessage(""); setLevel(0); setElapsed(0); setTranscript(""); setWords([]); setEvaluation(null); setSpeakingSubmitted(false);
      setAudioUrl((current) => { if (current) URL.revokeObjectURL(current); return ""; });
    } catch { setSpeakingQuestion(null); setMessage("Speaking prompt could not be loaded."); }
    finally { setPromptLoading(false); }
  }, [signedIn]);
  useEffect(() => { void loadSpeaking(); }, [loadSpeaking]);
  const reference = speakingQuestion?.audioScript ?? "";
  const playReference = async () => { if (!reference) return; try { const response = await fetch("/api/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: reference, voice: "marin" }) }); if (!response.ok) { const data = await json<{ error?: string }>(response); setMessage(data.error ?? "High-quality task audio is not configured."); return; } const url = URL.createObjectURL(await response.blob()); const audio = new Audio(url); audio.onended = () => URL.revokeObjectURL(url); await audio.play(); } catch { setMessage("High-quality task audio is unavailable."); } };
  const testMic = async () => { if (!navigator.mediaDevices?.getUserMedia || !("MediaRecorder" in window)) { setMessage("This browser does not support microphone recording."); setMicState("error"); return; } try { const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const context = new AudioContext(); const analyser = context.createAnalyser(); context.createMediaStreamSource(stream).connect(analyser); const data = new Uint8Array(analyser.frequencyBinCount); let frames = 0; const read = () => { analyser.getByteFrequencyData(data); setLevel(Math.min(100, Math.round((data.reduce((sum, value) => sum + value, 0) / data.length) * 1.8))); frames += 1; if (frames < 120) requestAnimationFrame(read); else { stream.getTracks().forEach((track) => track.stop()); void context.close(); setLevel(0); } }; read(); setMicState("ready"); setMessage(""); } catch (reason) { setMessage(reason instanceof DOMException && reason.name === "NotAllowedError" ? "Microphone permission was denied. Allow it in browser settings and try again." : "We could not start the microphone."); setMicState("error"); } };
  const start = async () => { try { const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); chunks.current = []; const next = new MediaRecorder(stream); recorder.current = next; next.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); }; next.onstop = async () => { const blob = new Blob(chunks.current, { type: next.mimeType || "audio/webm" }); stream.getTracks().forEach((track) => track.stop()); if (blob.size < 500) { setMessage("The recording appears silent or too short. Please try again."); setMicState("error"); return; } setAudioUrl(URL.createObjectURL(blob)); setMicState("recorded"); setTranscript(""); setEvaluation(null); setTranscribing(true); try { const form = new FormData(); form.append("audio", blob, "response.webm"); const response = await fetch("/api/transcribe", { method: "POST", body: form }); const data = await json<{ transcript?: string; words?: Array<{ word: string; start?: number; end?: number }>; error?: string }>(response); if (!response.ok || !data.transcript) { setMessage(data.error ?? "Speech-to-text is not configured — feedback on this task is unavailable."); return; } setTranscript(data.transcript); setWords(data.words ?? []); if (consent && signedIn) { const upload = new FormData(); upload.append("audio", blob, "response.webm"); upload.append("durationMs", String(Date.now() - startedAt.current)); upload.append("storageConsent", "true"); upload.append("trainingConsent", String(trainingConsent)); try { const uploaded = await fetch("/api/recordings", { method: "POST", body: upload }); if (!uploaded.ok) setMessage("The response was transcribed, but the optional recording could not be stored."); } catch { setMessage("The response was transcribed, but the optional recording could not be stored."); } } } catch { setMessage("Speech-to-text is unavailable — feedback on this task could not be produced."); } finally { setTranscribing(false); } }; startedAt.current = Date.now(); setElapsed(0); next.start(250); setMicState("recording"); timer.current = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 250); } catch { setMessage("Recording could not start. Check microphone permission and your selected input."); setMicState("error"); } };
  const stop = () => { if (recorder.current?.state === "recording") recorder.current.stop(); if (timer.current) window.clearInterval(timer.current); };
  const evaluate = async () => { if (!transcript || !speakingQuestion) return; setEvaluating(true); setMessage(""); let responseSaved = false; try { const saved = await fetch("/api/responses", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: speakingQuestion.id, answer: transcript, timeSpentSeconds: elapsed }) }); const savedData = await json<{ id?: string; error?: string }>(saved); if (!saved.ok || !savedData.id) { setMessage(savedData.error ?? "Response could not be saved."); return; } responseSaved = true; setSpeakingSubmitted(true); const response = await fetch("/api/evaluate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "speaking", transcript, taskType: speakingQuestion.taskType, prompt: speakingQuestion.prompt, durationMs: elapsed * 1000, responseWindowSeconds: 12, referenceSentence: reference, words, responseId: savedData.id }) }); const data = await json<{ evaluation?: SpeakingEvaluation; error?: string }>(response); if (!response.ok || !data.evaluation) setMessage(data.error ?? "AI evaluation is not configured — feedback on this task is unavailable."); else { setEvaluation(data.evaluation); await onProgress(); } } catch { setMessage(responseSaved ? "AI evaluation is unavailable — your response was saved." : "Response could not be saved."); } finally { setEvaluating(false); } };
  if (!signedIn) return <EmptyState signedIn={false} />;
  if (!speakingQuestion) return <><Header eyebrow="SPEAKING STUDIO" title="Listen & Repeat" text="Real recording, transcription, deterministic word alignment, and evidence-checked feedback." /><Card className="p-8 text-sm text-[#6f7d79]">{promptLoading ? "Selecting a speaking prompt…" : <span role="alert">{message || "Speaking prompt could not be loaded."}</span>}</Card></>;
  return <><Header eyebrow="SPEAKING STUDIO" title="Listen & Repeat" text="Real recording, transcription, deterministic word alignment, and evidence-checked feedback." /><div className="grid gap-4 lg:grid-cols-[1fr_320px]"><Card className="p-6 sm:p-8"><div className="mb-5 rounded-xl bg-[#f6f7f4] p-5 text-center"><p className="text-xs text-[#6f7d79]">Listen once, then repeat the sentence.</p><Button onClick={() => void playReference()}><Volume2 size={16} /> Play sentence</Button></div><div className="rounded-xl border border-[#e2e7e3] p-5"><div className="mb-4 flex justify-between"><div><strong className="text-sm">Microphone input</strong><p className="m-0 text-[10px] text-[#6f7d79]">{micState === "recording" ? `Recording · ${formatTime(elapsed)}` : micState === "recorded" ? "Response captured" : micState === "ready" ? "Microphone ready" : "Run a quick test"}</p></div><span className={`h-2.5 w-2.5 rounded-full ${micState === "recording" ? "animate-pulse bg-red-500" : micState === "ready" || micState === "recorded" ? "bg-emerald-500" : "bg-stone-300"}`} /></div><div className="mb-5 h-2 overflow-hidden rounded-full bg-[#edf0ed]"><div className="h-full bg-[#2b7a68]" style={{ width: `${level}%` }} /></div>{micState === "idle" || micState === "error" ? <Button secondary onClick={() => void testMic()}><Gauge size={14} /> Test microphone</Button> : micState === "recording" ? <Button onClick={stop}><Square size={14} /> Stop recording</Button> : <div className="flex flex-wrap gap-2"><Button onClick={() => void start()}><Mic2 size={14} /> {micState === "recorded" ? "Re-record" : "Start recording"}</Button>{audioUrl && <audio controls src={audioUrl} className="h-10 max-w-full" />}</div>}{message && <p role="alert" className="mt-3 text-xs text-red-700">{message}</p>}</div><label className="mt-4 flex gap-3 rounded-xl border border-[#e3e6e3] p-4 text-[10px]"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span><strong className="block">Store this recording for my review</strong>Audio storage is separate from model training and can be deleted.</span></label>{consent && <label className="mt-2 flex gap-3 rounded-xl border border-[#e3e6e3] p-4 text-[10px]"><input type="checkbox" checked={trainingConsent} onChange={(event) => setTrainingConsent(event.target.checked)} /><span><strong className="block">Allow model-training use</strong>Off by default. This optional choice is stored separately.</span></label>}{audioUrl && <div className="mt-5 rounded-xl bg-[#eff6f2] p-4"><p className="text-[9px] font-black tracking-widest text-[#648078]">AUTOMATIC TRANSCRIPT</p><p className="text-sm">{transcribing ? "Transcribing your recording…" : transcript || "Feedback unavailable until a real transcription is produced."}</p>{speakingSubmitted ? <Button secondary onClick={() => void loadSpeaking()}>Next speaking prompt <ArrowRight size={13} /></Button> : <Button disabled={!transcript || evaluating || transcribing} onClick={() => void evaluate()}>{evaluating ? "Evaluating…" : "Get speaking feedback"}</Button>}</div>}{evaluation && <SpeakingFeedback evaluation={evaluation} />}</Card><aside><Card className="p-5"><ShieldCheck className="text-[#2b7a68]" /><h3 className="mt-3 text-sm font-bold">Honest feedback</h3><p className="text-xs leading-5 text-[#6f7d79]">If a provider is unavailable, no transcript or score is invented. Quoted corrections must match what you actually said.</p></Card></aside></div></>;
}
function SpeakingFeedback({ evaluation }: { evaluation: SpeakingEvaluation }) { return <div className="mt-5 rounded-xl border border-[#d8e4de] p-5"><strong className="text-3xl">{evaluation.estimatedSectionScore}<small className="text-xs text-[#6f7d79]">/{SECTION_MAX}</small></strong><span className="ml-3 text-[10px] text-[#6f7d79]">Range {evaluation.confidenceRange.minimum}–{evaluation.confidenceRange.maximum}</span><h3 className="mt-4 text-sm font-bold">Priority improvement</h3><p className="text-xs">{evaluation.priorityImprovements[0]}</p>{evaluation.correctedPhrases.map((item) => <p key={item.original} className="text-xs"><q>{item.original}</q> → {item.corrected}</p>)}<p className="text-[9px] text-[#87928f]">{evaluation.disclaimer}</p></div>; }

function MistakeNotebook({ signedIn }: { signedIn: boolean }) {
  const [mistakes, setMistakes] = useState<Mistake[]>([]); const [loading, setLoading] = useState(true); const [filter, setFilter] = useState("All");
  const [loadError, setLoadError] = useState("");
  useEffect(() => { if (!signedIn) { setLoading(false); return; } void (async () => { try { const response = await fetch("/api/mistakes", { cache: "no-store" }); const data = await json<{ mistakes?: Mistake[]; error?: string }>(response); if (!response.ok) { setLoadError(data.error ?? "Saved mistakes could not be loaded."); return; } setMistakes(data.mistakes ?? []); } catch { setLoadError("Saved mistakes could not be loaded."); } finally { setLoading(false); } })(); }, [signedIn]);
  const visible = filter === "All" ? mistakes : mistakes.filter((item) => item.section === filter);
  return <><Header eyebrow="SPACED REVIEW" title="Mistake notebook" text="Wrong practice answers are stored here for durable review." action={<Link href="/practice" className="rounded-xl bg-[#174f47] px-4 py-3 text-xs font-bold text-white"><RotateCcw className="mr-2 inline" size={14} />Practice</Link>} />{!signedIn ? <EmptyState signedIn={false} /> : loading ? <Card className="p-8">Loading saved mistakes…</Card> : loadError ? <Card className="p-8 text-sm text-red-700"><p role="alert">{loadError}</p></Card> : !mistakes.length ? <Card className="p-8 text-center"><Brain className="mx-auto mb-3 text-[#2b7a68]" /><h2 className="text-lg font-bold">No saved mistakes yet</h2><p className="text-xs text-[#6f7d79]">A wrong objective answer will appear here immediately and remain after refresh.</p></Card> : <><div className="mb-4 flex gap-2">{["All", "Reading", "Listening", "Writing", "Speaking"].map((item) => <button key={item} onClick={() => setFilter(item)} className={`rounded-full px-3 py-2 text-[10px] font-bold ${filter === item ? "bg-[#174f47] text-white" : "border bg-white"}`}>{item}</button>)}</div><div className="space-y-3">{visible.map((item) => <Card key={item.id} className="p-5"><span className="text-[9px] font-bold uppercase text-[#6f7d79]">{item.section} · {item.skill.replaceAll("_", " ")}</span><h2 className="mt-1 text-sm font-bold">{item.original_prompt}</h2><p className="text-xs text-red-700">Your answer: {item.student_response}</p><p className="text-xs text-[#2b7a68]">Correct answer: {item.correct_response}</p><p className="text-xs text-[#596662]">{item.explanation}</p></Card>)}</div></>}</>;
}

function Progress({ scores, loading }: { scores: ScorePayload; loading: boolean }) {
  if (loading) return <Card className="p-8">Loading your evidence…</Card>;
  if (!scores.prediction) return <><Header eyebrow="PERFORMANCE ANALYTICS" title="Progress with context" text="Predicted score and raw accuracy are tracked separately." /><EmptyState /></>;
  const hasTotal = scores.prediction.total !== null && scores.prediction.confidence !== null;
  return <><Header eyebrow="PERFORMANCE ANALYTICS" title="Progress with context" text="Every number below comes from saved responses or score snapshots." /><div className="grid gap-3 sm:grid-cols-3"><Card className="p-5"><span className="text-[9px] font-black tracking-widest text-[#87928f]">PREDICTED SCORE</span><strong className="my-2 block text-3xl">{hasTotal ? `${scores.prediction.total}/${TOTAL_MAX}` : "—"}</strong><small>{hasTotal ? `Range ${scores.prediction.confidence![0]}–${scores.prediction.confidence![1]}` : "Complete scored work in all four sections"}</small></Card><Card className="p-5"><span className="text-[9px] font-black tracking-widest text-[#87928f]">EVIDENCE</span><strong className="my-2 block text-3xl">{scores.prediction.evidenceCount}</strong><small>scored responses and evaluations</small></Card><Card className="p-5"><span className="text-[9px] font-black tracking-widest text-[#87928f]">SNAPSHOTS</span><strong className="my-2 block text-3xl">{scores.snapshots.length}</strong><small>diagnostics and simulations</small></Card></div><Card className="mt-4 p-6"><h2 className="text-lg font-bold">Raw accuracy by task type</h2>{scores.accuracy.length ? <div className="mt-4 space-y-3">{scores.accuracy.map((row) => <div key={row.task_type}><div className="flex justify-between text-xs"><span>{row.task_type}</span><strong>{Math.round(Number(row.accuracy) * 100)}% · {row.attempts} attempts</strong></div><div className="mt-1 h-2 rounded-full bg-[#e9ece9]"><div className="h-full rounded-full bg-[#b66b43]" style={{ width: `${Math.round(Number(row.accuracy) * 100)}%` }} /></div></div>)}</div> : <p className="text-xs text-[#6f7d79]">No objective accuracy data yet.</p>}<p className="mt-4 text-[9px] text-[#87928f]">Accuracy is not a TOEFL score; it supports the prediction model.</p></Card><Card className="mt-4 p-6"><h2 className="text-lg font-bold">Score history</h2>{scores.snapshots.length ? <div className="mt-4 grid gap-2">{scores.snapshots.map((row) => <div key={`${row.taken_at}-${row.source}`} className="flex items-center justify-between rounded-xl bg-[#f6f7f4] p-4 text-xs"><span>{String(row.source)} · {new Date(String(row.taken_at)).toLocaleDateString()}</span><strong>{String(row.total)}/{TOTAL_MAX} · range {String(row.confidence_low)}–{String(row.confidence_high)}</strong></div>)}</div> : <p className="text-xs text-[#6f7d79]">Finish a diagnostic or mock with scored evidence in all four sections to create the first snapshot.</p>}</Card></>;
}

function Tutor({ target, prediction }: { target: number | null; prediction: Prediction | null }) {
  const [messages, setMessages] = useState<Array<{ role: "coach" | "student"; text: string }>>([{ role: "coach", text: "What would you like to work through today?" }]); const [input, setInput] = useState(""); const [sending, setSending] = useState(false);
  const ask = async () => { const message = input.trim(); if (!message) return; setMessages((current) => [...current, { role: "student", text: message }]); setInput(""); setSending(true); try { const response = await fetch("/api/tutor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message, context: { targetScore: target, prediction: prediction?.total ?? null, priorities: prediction?.drivers.slice(0, 3) ?? [] } }) }); const data = await json<{ reply?: string; error?: string }>(response); setMessages((current) => [...current, { role: "coach", text: data.reply ?? data.error ?? "The tutor is temporarily unavailable." }]); } catch { setMessages((current) => [...current, { role: "coach", text: "The tutor is temporarily unavailable." }]); } finally { setSending(false); } };
  return <><Header eyebrow="AI TUTOR" title="A precise coach, on demand" text="The server blocks tutoring during every live strict attempt." /><Card className="mx-auto flex min-h-[560px] max-w-3xl flex-col p-5"><div className="flex-1 space-y-3">{messages.map((message, index) => <div key={index} className={`flex ${message.role === "student" ? "justify-end" : "justify-start"}`}><p className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-5 ${message.role === "student" ? "bg-[#174f47] text-white" : "bg-[#f1f4f1]"}`}>{message.text}</p></div>)}</div><div className="flex gap-2 border-t pt-4"><textarea value={input} onChange={(event) => setInput(event.target.value)} className="min-h-12 flex-1 rounded-xl border p-3 text-xs" placeholder="Ask about a question, grammar pattern, or strategy…" /><Button disabled={sending} onClick={() => void ask()}><ArrowRight size={16} /></Button></div></Card></>;
}

function SettingsScreen(props: { user: Props["user"]; target: number | null; setTarget: (value: number | null) => void; weeklyHours: number; setWeeklyHours: (value: number) => void; supportLanguage: "english" | "english-portuguese"; setSupportLanguage: (value: "english" | "english-portuguese") => void; reducedMotion: boolean; setReducedMotion: (value: boolean) => void; highContrastCharts: boolean; setHighContrastCharts: (value: boolean) => void; extendedTimer: boolean; setExtendedTimer: (value: boolean) => void; largerText: boolean; setLargerText: (value: boolean) => void; setToast: (value: string) => void; setError: (value: string) => void }) {
  const [saving, setSaving] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);
  const save = async () => { if (props.target === null) { props.setError("Enter a target score."); return; } const validation = validateTarget(props.target); if (!validation.valid) { props.setError(validation.message ?? "Invalid target."); return; } setSaving(true); try { const response = await fetch("/api/profile", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetScore: props.target, weeklyHours: props.weeklyHours, supportLanguage: props.supportLanguage, reducedMotion: props.reducedMotion, highContrastCharts: props.highContrastCharts, extendedTimer: props.extendedTimer, largerText: props.largerText }) }); const data = await json<{ error?: string }>(response); if (response.ok) props.setToast("Preferences saved securely."); else props.setError(data.error ?? "Preferences could not be saved."); } catch { props.setError("Preferences could not be saved."); } finally { setSaving(false); } };
  const exportData = async () => { setAccountBusy(true); try { const response = await fetch("/api/account"); const data = await json<Record<string, unknown> & { error?: string }>(response); if (!response.ok) { props.setError(data.error ?? "Data could not be exported."); return; } const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "malus-toefl-coach-export.json"; link.click(); URL.revokeObjectURL(url); } catch { props.setError("Data could not be exported."); } finally { setAccountBusy(false); } };
  const deleteData = async () => { if (!window.confirm("Permanently delete your account data and all saved recordings? This cannot be undone.")) return; setAccountBusy(true); try { const response = await fetch("/api/account", { method: "DELETE" }); if (response.ok) { props.setToast("Account data and recordings were deleted."); window.location.assign("/"); } else { const data = await json<{ error?: string }>(response); props.setError(data.error ?? "Deletion could not be verified."); } } catch { props.setError("Deletion could not be verified."); } finally { setAccountBusy(false); } };
  return <><Header eyebrow="PREFERENCES & PRIVACY" title="Settings" text="Control your study goal, accessibility, and saved data." /><div className="grid gap-4 lg:grid-cols-[1fr_320px]"><div className="space-y-4"><Card className="p-6"><h2 className="text-lg font-bold">Study goal</h2><label className="mt-4 block text-xs font-bold">Target score (0–{TOTAL_MAX})<input type="number" min="0" max={TOTAL_MAX} value={props.target ?? ""} onChange={(event) => props.setTarget(event.target.value === "" ? null : Number(event.target.value))} className="mt-2 block w-full rounded-xl border p-3" /></label><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">Explanation language<select value={props.supportLanguage} onChange={(event) => props.setSupportLanguage(event.target.value as typeof props.supportLanguage)} className="mt-2 block w-full rounded-xl border bg-white p-3"><option value="english-portuguese">English + Portuguese support</option><option value="english">English only</option></select></label><label className="text-xs font-bold">Weekly study time<select value={props.weeklyHours} onChange={(event) => props.setWeeklyHours(Number(event.target.value))} className="mt-2 block w-full rounded-xl border bg-white p-3"><option value="4">4 hours</option><option value="6">6 hours</option><option value="8">8 hours</option></select></label></div><div className="mt-4"><Button disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save preferences"}</Button></div></Card><Card className="p-6"><h2 className="text-lg font-bold">Accessibility</h2>{[["Reduced motion", props.reducedMotion, props.setReducedMotion], ["High-contrast chart patterns", props.highContrastCharts, props.setHighContrastCharts], ["Extended timer accommodation", props.extendedTimer, props.setExtendedTimer], ["Larger interface text", props.largerText, props.setLargerText]].map(([label, checked, setter]) => <label key={String(label)} className="flex justify-between border-b py-3 text-xs">{String(label)}<input type="checkbox" checked={Boolean(checked)} onChange={(event) => (setter as (value: boolean) => void)(event.target.checked)} /></label>)}</Card><Card className="p-6"><h2 className="text-lg font-bold">Your data</h2><p className="text-xs text-[#6f7d79]">Export your learning history or permanently remove D1 records and every R2 recording.</p><div className="flex flex-wrap gap-2"><Button secondary disabled={accountBusy} onClick={() => void exportData()}><Download size={14} /> Export data</Button><button disabled={accountBusy} onClick={() => void deleteData()} className="rounded-xl border border-red-200 px-4 py-3 text-xs font-bold text-red-700 disabled:opacity-50"><Trash2 className="mr-2 inline" size={14} />Delete account data</button></div></Card></div><Card className="h-fit p-5"><strong>{props.user?.displayName ?? "Local preview"}</strong><p className="text-[10px] text-[#6f7d79]">{props.user?.email ?? "Sign in to sync"}</p>{props.user && <a href="/signout-with-chatgpt?return_to=%2F" className="text-xs font-bold text-[#174f47]">Sign out</a>}</Card></div></>;
}

function Onboarding({ target, setTarget, setError }: { target: number | null; setTarget: (value: number | null) => void; setError: (value: string) => void }) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const save = async () => { if (target === null) { setError("Enter a target score."); return; } const validation = validateTarget(target); if (!validation.valid) { setError(validation.message ?? "Invalid target."); return; } setSaving(true); try { const response = await fetch("/api/profile", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetScore: target, onboardingCompleted: true, weeklyHours: 6, preferredDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Saturday"], supportLanguage: "english-portuguese" }) }); if (!response.ok) { const data = await json<{ error?: string }>(response); setError(data.error ?? "Profile could not be saved."); return; } window.location.assign("/diagnostic"); } catch { setError("Profile could not be saved."); } finally { setSaving(false); } };
  return <div className="mx-auto max-w-2xl"><Header eyebrow={`STEP ${step} OF 3`} title="Build your starting plan" text="A few preferences before the real diagnostic." /><Card className="p-6 sm:p-8">{step === 1 ? <div><h2 className="text-lg font-bold">Your exam</h2><p className="text-xs text-[#6f7d79]">This coach prepares you for TOEFL iBT practice with unofficial estimates.</p><label className="mt-4 flex gap-3 rounded-xl border p-4 text-sm font-bold"><input type="checkbox" defaultChecked /> I’m preparing for TOEFL iBT</label></div> : step === 2 ? <div><h2 className="text-lg font-bold">Your target</h2><label className="mt-4 block text-xs font-bold">Desired score (0–{TOTAL_MAX})<input type="number" value={target ?? ""} onChange={(event) => setTarget(event.target.value === "" ? null : Number(event.target.value))} className="mt-2 block w-full rounded-xl border p-4 text-xl font-bold" /></label></div> : <div><h2 className="text-lg font-bold">How you learn</h2><p className="text-xs text-[#6f7d79]">English explanations include concise Portuguese support by default. You can change this later.</p><label className="mt-4 flex gap-3 rounded-xl border p-4 text-xs"><input type="radio" defaultChecked /> English with Portuguese support</label></div>}<div className="mt-7 flex justify-between">{step > 1 ? <Button secondary onClick={() => setStep(step - 1)}>Back</Button> : <span />}{step < 3 ? <Button onClick={() => setStep(step + 1)}>Continue <ArrowRight size={14} /></Button> : <Button disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Create my plan"} <ArrowRight size={14} /></Button>}</div></Card></div>;
}
