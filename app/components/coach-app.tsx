"use client";

/* eslint-disable @next/next/no-html-link-for-pages -- auth endpoints are server redirects, not application pages */

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Brain,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Download,
  FileText,
  Flame,
  Gauge,
  Headphones,
  LayoutDashboard,
  Lightbulb,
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
  AlertCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SpeakingEvaluation, WritingEvaluation } from "@/lib/ai/schemas";

export type Screen =
  | "dashboard"
  | "plan"
  | "learn"
  | "practice"
  | "mocks"
  | "speaking"
  | "tutor"
  | "mistakes"
  | "progress"
  | "settings"
  | "onboarding"
  | "diagnostic";
type IconType = ComponentType<{
  size?: number;
  strokeWidth?: number;
  className?: string;
}>;
type Props = {
  user: { displayName: string; email: string } | null;
  initialScreen: Screen;
};
type SavedCoachState = {
  targetScore?: number;
  weeklyHours?: number;
  supportLanguage?: "english" | "english-portuguese";
  draft?: string;
  reducedMotion?: boolean;
  highContrastCharts?: boolean;
  extendedTimer?: boolean;
  largerText?: boolean;
};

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

const scoreData = [
  { label: "Reading", value: 27, color: "#2b7a68", change: "+2.0" },
  { label: "Listening", value: 28, color: "#4f6f9f", change: "+1.5" },
  { label: "Speaking", value: 25, color: "#b66b43", change: "+3.0" },
  { label: "Writing", value: 26, color: "#7b6193", change: "+2.0" },
];
const trendData = [
  {
    week: "Jul 6",
    total: 96,
    reading: 24,
    listening: 25,
    speaking: 22,
    writing: 25,
  },
  {
    week: "Jul 20",
    total: 99,
    reading: 25,
    listening: 26,
    speaking: 23,
    writing: 25,
  },
  {
    week: "Aug 3",
    total: 101,
    reading: 26,
    listening: 27,
    speaking: 23,
    writing: 25,
  },
  {
    week: "Aug 17",
    total: 104,
    reading: 26,
    listening: 28,
    speaking: 25,
    writing: 25,
  },
  {
    week: "Today",
    total: 106,
    reading: 27,
    listening: 28,
    speaking: 25,
    writing: 26,
  },
];
const accuracyData = [
  { task: "Academic passage", accuracy: 84 },
  { task: "Daily life", accuracy: 91 },
  { task: "Academic talk", accuracy: 88 },
  { task: "Interview", accuracy: 74 },
  { task: "Email", accuracy: 82 },
  { task: "Discussion", accuracy: 79 },
];
const practiceQuestion = {
  passage:
    "The passage emphasizes that small, repeated interventions can create measurable long-term effects. Researchers note that context matters, and they caution against treating correlation as proof of causation.",
  prompt: "Which statement best captures the key point about urban planning?",
  options: [
    "It presents the central claim and its qualification.",
    "It introduces an unrelated historical detail.",
    "It rejects the evidence without explanation.",
    "It focuses only on a minor example.",
  ],
  answer: 0,
};
const plan: Array<{
  day: string;
  date: string;
  title: string;
  meta: string;
  screen: Screen;
  done?: boolean;
  current?: boolean;
}> = [
  {
    day: "MON",
    date: "24",
    title: "Reading precision",
    meta: "Academic passage · 35 min",
    screen: "practice",
    done: true,
  },
  {
    day: "TUE",
    date: "25",
    title: "Listening structure",
    meta: "Academic talk · 40 min",
    screen: "learn",
    done: true,
  },
  {
    day: "WED",
    date: "26",
    title: "Speaking fluency",
    meta: "Interview + repeat · 35 min",
    screen: "speaking",
    current: true,
  },
  {
    day: "THU",
    date: "27",
    title: "Email clarity",
    meta: "Writing · 30 min",
    screen: "practice",
  },
  {
    day: "SAT",
    date: "29",
    title: "Weekly mini-test",
    meta: "All skills · 45 min",
    screen: "mocks",
  },
];
const lessons = [
  {
    title: "Read an Academic Passage",
    section: "Reading",
    level: "Strategy",
    progress: 72,
    minutes: 18,
    icon: BookOpen,
  },
  {
    title: "Academic Talk Structure",
    section: "Listening",
    level: "Advanced",
    progress: 45,
    minutes: 22,
    icon: Headphones,
  },
  {
    title: "Interview: Develop an Answer",
    section: "Speaking",
    level: "Strategy",
    progress: 30,
    minutes: 15,
    icon: Mic2,
  },
  {
    title: "Write a Clear Email",
    section: "Writing",
    level: "Foundation",
    progress: 90,
    minutes: 16,
    icon: FileText,
  },
  {
    title: "Inference Without Guessing",
    section: "Reading",
    level: "Advanced",
    progress: 10,
    minutes: 20,
    icon: Brain,
  },
  {
    title: "Pronunciation & Intelligibility",
    section: "Speaking",
    level: "Foundation",
    progress: 55,
    minutes: 18,
    icon: Volume2,
  },
];
const lessonDetail = {
  explanation:
    "Academic passage questions reward a precise reading of relationships between ideas. Your task is to identify what the text states, implies, contrasts, and supports—without importing outside knowledge.",
  measures:
    "Comprehension of main ideas, supporting evidence, inference, vocabulary in context, and organization.",
  example:
    "If a passage says a policy helped only where implementation was consistent, the main idea must preserve both the benefit and the condition.",
  strategy: [
    "Read the first and final sentence of each paragraph for structure.",
    "Name the role of each paragraph in three to five words.",
    "Predict the answer before reading the options.",
    "Eliminate choices that are too broad, too narrow, or unsupported.",
  ],
  mistakes: [
    "Choosing an option that is true but not central.",
    "Treating a qualified claim as absolute.",
    "Using background knowledge instead of passage evidence.",
  ],
};
const mistakes = [
  {
    section: "Speaking",
    skill: "Fluency",
    title: "Long pause before examples",
    response: "I think… [3.4s] for example, the library…",
    correct:
      "I think the library is better because, for example, it provides quiet space.",
    due: "Today",
    status: "Learning",
  },
  {
    section: "Reading",
    skill: "Inference",
    title: "Overstated conclusion",
    response: "The program always improves outcomes.",
    correct:
      "The program may improve outcomes when implementation is consistent.",
    due: "Tomorrow",
    status: "Reviewing",
  },
  {
    section: "Writing",
    skill: "Grammar",
    title: "Purpose infinitive",
    response: "I am writing for ask…",
    correct: "I am writing to ask…",
    due: "Aug 30",
    status: "Learning",
  },
];

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}
function sectionColor(section: string) {
  return section === "Reading"
    ? "bg-emerald-50 text-emerald-700"
    : section === "Listening"
      ? "bg-blue-50 text-blue-700"
      : section === "Speaking"
        ? "bg-orange-50 text-orange-700"
        : "bg-violet-50 text-violet-700";
}

export default function CoachApp({ user, initialScreen }: Props) {
  const screen = initialScreen;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [targetScore, setTargetScore] = useState(115);
  const [weeklyHours, setWeeklyHours] = useState(6);
  const [supportLanguage, setSupportLanguage] = useState<
    "english" | "english-portuguese"
  >("english-portuguese");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highContrastCharts, setHighContrastCharts] = useState(false);
  const [extendedTimer, setExtendedTimer] = useState(false);
  const [largerText, setLargerText] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [onboardStep, setOnboardStep] = useState(1);
  const [diagnosticStep, setDiagnosticStep] = useState(0);
  const [diagnosticDone, setDiagnosticDone] = useState(false);
  const [practiceChoice, setPracticeChoice] = useState<number | null>(null);
  const [practiceSubmitted, setPracticeSubmitted] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [mockActive, setMockActive] = useState(false);
  const [mockSeconds, setMockSeconds] = useState(15 * 60);
  const [writing, setWriting] = useState("");
  const [writingStatus, setWritingStatus] = useState("Not started");
  const [writingEvaluation, setWritingEvaluation] =
    useState<WritingEvaluation | null>(null);
  const [tutorInput, setTutorInput] = useState("");
  const rootRef = useRef<HTMLElement>(null);
  const [messages, setMessages] = useState([
    {
      role: "coach",
      text: "Good morning, Malu. What would you like to work through today?",
    },
  ]);
  const [error, setError] = useState("");
  const mockDeadline = useRef<number | null>(null);

  useEffect(() => {
    rootRef.current?.setAttribute("data-hydrated", "true");
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) return;
        const data = (await response.json()) as {
          state?: SavedCoachState | null;
        };
        if (cancelled || !data.state) return;
        if (typeof data.state.targetScore === "number")
          setTargetScore(data.state.targetScore);
        if (typeof data.state.weeklyHours === "number")
          setWeeklyHours(data.state.weeklyHours);
        if (data.state.supportLanguage)
          setSupportLanguage(data.state.supportLanguage);
        if (typeof data.state.draft === "string") setWriting(data.state.draft);
        setReducedMotion(Boolean(data.state.reducedMotion));
        setHighContrastCharts(Boolean(data.state.highContrastCharts));
        setExtendedTimer(Boolean(data.state.extendedTimer));
        setLargerText(Boolean(data.state.largerText));
      } catch {
        // The app remains fully usable if saved preferences cannot be loaded.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!mockActive) {
      mockDeadline.current = null;
      return;
    }
    mockDeadline.current ??= Date.now() + mockSeconds * 1000;
    const timer = window.setInterval(() => {
      const value = Math.max(
        0,
        Math.ceil(((mockDeadline.current ?? Date.now()) - Date.now()) / 1000),
      );
      setMockSeconds(value);
      if (value === 0) {
        setMockActive(false);
        setToast("Mini-test submitted automatically.");
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [mockActive, mockSeconds]);

  useEffect(() => {
    if (!writing) return;
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/profile", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ targetScore, draft: writing }),
        });
        setWritingStatus(response.ok ? "Saved securely" : "Saved on this page");
      } catch {
        setWritingStatus("Saved on this page");
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [writing, targetScore]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const go = (next: Screen) => {
    setMobileOpen(false);
    setError("");
    window.location.assign(pathFor(next));
  };
  const saveProfile = async () => {
    if (targetScore < 0 || targetScore > 120) {
      setError(
        targetScore === 125
          ? "The maximum supported TOEFL score is 120. Change the target to 120, or confirm whether you are preparing for a different English exam."
          : "Choose a target from 0 to 120.",
      );
      return;
    }
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          targetScore,
          onboardingCompleted: true,
          weeklyHours: 6,
          preferredDays: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Saturday",
          ],
          supportLanguage: "english-portuguese",
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok)
        throw new Error(data.error ?? "Your study profile could not be saved.");
      setToast("Your study profile is ready.");
      go("diagnostic");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Your study profile could not be saved.",
      );
    }
  };

  const submitWriting = async () => {
    if (writing.trim().split(/\s+/).length < 20) {
      setError("Write at least 20 words before requesting feedback.");
      return;
    }
    setWritingStatus("Evaluating…");
    setError("");
    try {
      const response = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "writing",
          response: writing,
          taskType: "Write an Email",
          prompt:
            "Ask a professor for an alternate office-hour time and explain the conflict.",
        }),
      });
      const data = (await response.json()) as {
        evaluation?: WritingEvaluation;
        error?: string;
      };
      if (!response.ok || !data.evaluation)
        throw new Error(data.error ?? "Evaluation failed");
      setWritingEvaluation(data.evaluation);
      setWritingStatus("Feedback ready");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Evaluation failed.");
      setWritingStatus("Saved");
    }
  };

  const askTutor = async () => {
    const text = tutorInput.trim();
    if (!text || mockActive) return;
    setMessages((current) => [...current, { role: "student", text }]);
    setTutorInput("");
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: text,
          activeTest: mockActive,
          context: {
            targetScore,
            weakestSkill: "speaking fluency",
            predictedTotal: 106,
          },
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };
      setMessages((current) => [
        ...current,
        {
          role: "coach",
          text:
            data.reply ??
            data.error ??
            "I could not respond just now. Please try again.",
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          role: "coach",
          text: "I could not respond just now. Please try again.",
        },
      ]);
    }
  };

  return (
    <main
      ref={rootRef}
      data-hydrated="false"
      data-high-contrast-charts={highContrastCharts ? "true" : "false"}
      className={`min-h-screen bg-[#f7f8f5] text-[#1f2b2a] ${reducedMotion ? "coach-reduced-motion" : ""} ${largerText ? "coach-large-text" : ""}`}
    >
      {toast && (
        <div
          role="status"
          className="fixed right-5 top-5 z-[80] flex items-center gap-2 rounded-xl bg-[#174f47] px-4 py-3 text-sm font-semibold text-white shadow-xl"
        >
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
      {error && screen !== "onboarding" && (
        <div
          role="alert"
          className="fixed bottom-5 right-5 z-[80] flex max-w-sm items-start gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-700 shadow-xl"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}
      {mobileOpen && (
        <button
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[244px] flex-col border-r border-[#e2e7e3] bg-[#fbfcfa] px-5 py-6 transition-transform lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Link href="/" className="mb-6 flex items-center gap-3 px-2 text-left">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#174f47] font-bold text-white">
            M
          </span>
          <span className="grid leading-tight">
            <strong className="font-[family-name:var(--font-display)]">
              Malu&apos;s
            </strong>
            <small className="text-[11px] text-[#6f7d79]">TOEFL Coach</small>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="space-y-1">
          {nav.slice(0, 7).map((item) => (
            <NavButton key={item.id} item={item} active={screen === item.id} />
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-[#e2e7e3] pt-4">
          {nav.slice(7).map((item) => (
            <NavButton key={item.id} item={item} active={screen === item.id} />
          ))}
          <div className="mt-4 rounded-xl border border-[#e2e7e3] bg-white p-3.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#6f7d79]">Weekly goal</span>
              <strong>4h 20m</strong>
            </div>
            <div className="my-2.5 h-1.5 overflow-hidden rounded-full bg-[#e9ece9]">
              <div className="h-full w-[72%] bg-[#2b7a68]" />
            </div>
            <span className="text-[10px] text-[#87928f]">of 6 hours · 72%</span>
          </div>
        </div>
      </aside>
      <section className="min-h-screen lg:pl-[244px]">
        <header className="sticky top-0 z-30 flex h-[70px] items-center gap-3 border-b border-[#e2e7e3] bg-white/85 px-4 backdrop-blur-lg sm:px-7 lg:px-12">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>
          {mockActive ? (
            <div className="flex items-center gap-2 rounded-full bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
              <LockKeyhole size={14} /> Strict simulation ·{" "}
              {formatTime(mockSeconds)}
            </div>
          ) : (
            <div className="hidden items-center gap-2 rounded-full border border-[#e2e7e3] bg-white px-3 py-2 text-[11px] text-[#6f7d79] sm:flex">
              <Flame size={14} className="text-[#c06b3d]" />
              <strong className="text-[#1f2b2a]">12</strong> day streak
            </div>
          )}
          <div className="ml-auto flex items-center gap-2">
            {!user && (
              <Link
                href="/signin-with-chatgpt?return_to=%2F"
                className="rounded-lg bg-[#174f47] px-3 py-2 text-xs font-bold text-white"
              >
                Sign in to save
              </Link>
            )}
            <button
              onClick={() => setNotificationsOpen((current) => !current)}
              className="grid h-9 w-9 place-items-center rounded-full border border-[#e2e7e3] bg-white"
              aria-label="Notifications"
              aria-expanded={notificationsOpen}
            >
              <Bell size={16} />
            </button>
            <Link
              href="/settings"
              className="grid h-9 w-9 place-items-center rounded-full bg-[#efe8dc] text-[10px] font-extrabold text-[#6e5038]"
              aria-label="Open profile"
            >
              {user?.displayName.slice(0, 2).toUpperCase() ?? "MI"}
            </Link>
          </div>
        </header>
        {notificationsOpen && (
          <div className="fixed right-4 top-[62px] z-40 w-[min(340px,calc(100vw-2rem))] rounded-2xl border border-[#dfe4e1] bg-white p-4 shadow-xl sm:right-7 lg:right-12">
            <div className="mb-3 flex items-center justify-between">
              <strong className="text-sm">Notifications</strong>
              <button
                onClick={() => {
                  setNotificationsOpen(false);
                  setToast("Notifications marked as read.");
                }}
                className="text-[10px] font-bold text-[#174f47]"
              >
                Mark all read
              </button>
            </div>
            <div className="space-y-2 text-xs text-[#596662]">
              <p className="rounded-lg bg-[#f1f6f2] p-3">
                12 vocabulary cards are ready for review.
              </p>
              <p className="rounded-lg bg-[#f6f7f4] p-3">
                Your speaking session is scheduled for today.
              </p>
            </div>
          </div>
        )}
        <div className="mx-auto w-full max-w-[1160px] px-4 py-7 sm:px-7 lg:px-10 lg:py-10">
          {screen === "dashboard" && <Dashboard go={go} />}
          {screen === "plan" && <StudyPlan go={go} />}
          {screen === "learn" && (
            <Learn open={lessonOpen} setOpen={setLessonOpen} go={go} />
          )}
          {screen === "practice" && (
            <Practice
              choice={practiceChoice}
              setChoice={setPracticeChoice}
              submitted={practiceSubmitted}
              setSubmitted={setPracticeSubmitted}
              writing={writing}
              setWriting={setWriting}
              writingStatus={writingStatus}
              setWritingStatus={setWritingStatus}
              evaluation={writingEvaluation}
              submitWriting={submitWriting}
            />
          )}
          {screen === "mocks" && (
            <MockTests
              active={mockActive}
              setActive={setMockActive}
              seconds={mockSeconds}
              setSeconds={setMockSeconds}
              extendedTime={extendedTimer}
            />
          )}
          {screen === "speaking" && <SpeakingStudio signedIn={Boolean(user)} />}
          {screen === "tutor" && (
            <Tutor
              messages={messages}
              input={tutorInput}
              setInput={setTutorInput}
              ask={askTutor}
              disabled={mockActive}
            />
          )}
          {screen === "mistakes" && <MistakeNotebook go={go} />}
          {screen === "progress" && <Progress />}
          {screen === "settings" && (
            <SettingsScreen
              user={user}
              target={targetScore}
              setTarget={setTargetScore}
              setToast={setToast}
              setError={setError}
              weeklyHours={weeklyHours}
              setWeeklyHours={setWeeklyHours}
              supportLanguage={supportLanguage}
              setSupportLanguage={setSupportLanguage}
              reducedMotion={reducedMotion}
              setReducedMotion={setReducedMotion}
              highContrastCharts={highContrastCharts}
              setHighContrastCharts={setHighContrastCharts}
              extendedTimer={extendedTimer}
              setExtendedTimer={setExtendedTimer}
              largerText={largerText}
              setLargerText={setLargerText}
            />
          )}
          {screen === "onboarding" && (
            <Onboarding
              step={onboardStep}
              setStep={setOnboardStep}
              target={targetScore}
              setTarget={setTargetScore}
              error={error}
              save={saveProfile}
            />
          )}
          {screen === "diagnostic" && (
            <Diagnostic
              step={diagnosticStep}
              setStep={setDiagnosticStep}
              done={diagnosticDone}
              setDone={setDiagnosticDone}
              go={go}
            />
          )}
        </div>
      </section>
    </main>
  );
}

function pathFor(screen: Screen) {
  return screen === "dashboard" ? "/" : `/${screen}`;
}

function NavButton({
  item,
  active,
}: {
  item: { id: Screen; label: string; icon: IconType };
  active: boolean;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={pathFor(item.id)}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] font-semibold ${active ? "bg-[#e4f1eb] text-[#174f47]" : "text-[#596662] hover:bg-[#eef2ee]"}`}
    >
      <Icon size={17} strokeWidth={1.8} />
      {item.label}
      {item.id === "tutor" && (
        <span className="ml-auto rounded-full bg-[#e7ddd2] px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-[#815936]">
          New
        </span>
      )}
    </Link>
  );
}

function Header({
  eyebrow,
  title,
  text,
  action,
}: {
  eyebrow: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-[10px] font-extrabold tracking-[.14em] text-[#87928f]">
          {eyebrow}
        </p>
        <h1 className="mb-1 font-[family-name:var(--font-display)] text-3xl font-bold tracking-[-.04em] sm:text-4xl">
          {title}
        </h1>
        <p className="mb-0 text-sm text-[#6f7d79]">{text}</p>
      </div>
      {action}
    </div>
  );
}
function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold transition disabled:cursor-not-allowed disabled:opacity-45 ${secondary ? "border border-[#d9dfdb] bg-white text-[#2d3a37] hover:bg-[#f4f6f3]" : "bg-[#174f47] text-white shadow-[0_7px_18px_rgba(23,79,71,.15)] hover:bg-[#0f423b]"}`}
    >
      {children}
    </button>
  );
}
function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-[#e2e7e3] bg-white ${className}`}
    >
      {children}
    </section>
  );
}

function Dashboard({ go }: { go: (screen: Screen) => void }) {
  return (
    <>
      <Header
        eyebrow="WEDNESDAY, AUGUST 26"
        title="Good morning, Malu."
        text="You’re building momentum. Let’s make today count."
        action={
          <Button onClick={() => go("plan")}>
            Continue studying <ArrowRight size={15} />
          </Button>
        }
      />
      <Link
        href="/diagnostic"
        className="mb-4 flex w-full items-center justify-between rounded-xl border border-[#d8e5de] bg-[#edf6f0] px-4 py-3 text-left text-xs text-[#315c50]"
      >
        <span>
          <strong>Make your plan more precise.</strong> Complete the four-skill
          diagnostic to refresh your baseline.
        </span>
        <ArrowRight size={16} />
      </Link>
      <Card className="flex flex-col items-start justify-between gap-6 bg-[linear-gradient(115deg,#f1f7f2,#fbfdfb_58%,#f4f1e9)] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-5 sm:gap-7">
          <div className="relative grid h-[100px] w-[100px] shrink-0 place-items-center rounded-full bg-[conic-gradient(#2b7a68_0_88.3%,#dce6e1_88.3%)] before:absolute before:inset-[8px] before:rounded-full before:bg-[#fbfdfb]">
            <span className="relative font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight">
              106
              <small className="text-[10px] font-medium text-[#6f7d79]">
                /120
              </small>
            </span>
          </div>
          <div>
            <p className="mb-2 text-[9px] font-extrabold tracking-[.14em] text-[#87928f]">
              CURRENT PREDICTION
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              9 points from your goal
            </h2>
            <p className="mb-1 mt-2 text-xs font-bold text-[#2b7a68]">
              Confidence range: 102–110
            </p>
            <p className="m-0 text-[9px] text-[#8b9693]">
              Unofficial estimate · Not produced, reviewed, or endorsed by ETS
            </p>
          </div>
        </div>
        <div className="w-full border-t border-[#dce2de] pt-4 sm:w-52 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
          <span className="text-xs text-[#6f7d79]">Target score</span>
          <strong className="my-1 block font-[family-name:var(--font-display)] text-3xl">
            115<small className="text-xs text-[#6f7d79]">/120</small>
          </strong>
          <span className="flex items-center gap-2 border-t border-[#e1e5e2] pt-2 text-[10px] text-[#6f7d79]">
            <Clock3 size={13} /> Test day · Nov 14
          </span>
        </div>
      </Card>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {scoreData.map((score) => (
          <Card key={score.label} className="p-4">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#5f6d69]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: score.color }}
              />
              {score.label}
              <span className="ml-auto text-[9px] text-[#2b7a68]">
                {score.change}
              </span>
            </div>
            <div className="my-3 font-[family-name:var(--font-display)] text-2xl font-bold">
              {score.value}
              <small className="text-[10px] font-medium text-[#8b9693]">
                /30
              </small>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-[#e9ece9]">
              <div
                className="h-full rounded-full"
                style={{
                  background: score.color,
                  width: `${(score.value / 30) * 100}%`,
                }}
              />
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Card className="p-6">
          <div className="flex justify-between">
            <div>
              <p className="mb-2 text-[9px] font-extrabold tracking-[.14em] text-[#87928f]">
                TODAY&apos;S SESSION
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                Strengthen speaking fluency
              </h2>
            </div>
            <span className="h-fit rounded-lg bg-[#f1f4f1] px-2 py-1 text-[9px] text-[#6f7d79]">
              35 min
            </span>
          </div>
          <div className="my-5 space-y-3">
            {[
              [Mic2, "Listen & Repeat · Rhythm", "Targeted drill · 10 min"],
              [
                Sparkles,
                "Campus interview practice",
                "Speaking Studio · 15 min",
              ],
              [BookOpen, "Academic vocabulary review", "12 words due · 10 min"],
            ].map(([I, title, meta]) => {
              const Icon = I as IconType;
              return (
                <button
                  key={String(title)}
                  onClick={() =>
                    go(
                      title === "Academic vocabulary review"
                        ? "learn"
                        : "speaking",
                    )
                  }
                  className="grid w-full grid-cols-[36px_1fr_auto] items-center gap-3 text-left"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#e4f1eb] text-[#2b7a68]">
                    <Icon size={16} />
                  </span>
                  <span className="grid">
                    <strong className="text-[11px]">{String(title)}</strong>
                    <small className="text-[9px] text-[#87928f]">
                      {String(meta)}
                    </small>
                  </span>
                  <ChevronRight size={16} className="text-[#a4adaa]" />
                </button>
              );
            })}
          </div>
          <Button onClick={() => go("plan")}>
            Start today&apos;s session <ArrowRight size={14} />
          </Button>
        </Card>
        <Card className="border-[#e9dfd1] bg-[#f3eee6] p-6">
          <div className="flex justify-between">
            <div>
              <p className="mb-2 text-[9px] font-extrabold tracking-[.14em] text-[#87928f]">
                FOCUS AREA
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                Speaking pace
              </h2>
            </div>
            <TrendingUp size={18} className="text-[#9a704f]" />
          </div>
          <p className="my-5 text-xs leading-6 text-[#5f6a67]">
            Your ideas are strong, but pauses reduce clarity. Aim for a steady
            125–145 words per minute.
          </p>
          <div className="rounded-xl border border-[#e2d6c7] bg-white/45 p-3 text-[10px] leading-relaxed text-[#6d716d]">
            <strong className="text-[#1f2b2a]">Coach&apos;s note</strong>
            <p className="mb-0 mt-1">
              “Connect your examples with one clear transition before adding
              detail.”
            </p>
          </div>
          <button
            onClick={() => go("speaking")}
            className="mt-4 flex items-center gap-2 text-[11px] font-extrabold text-[#174f47]"
          >
            Practice this skill <ArrowRight size={13} />
          </button>
        </Card>
      </div>
    </>
  );
}

function StudyPlan({ go }: { go: (screen: Screen) => void }) {
  const [adjusting, setAdjusting] = useState(false);
  const [sessionLength, setSessionLength] = useState("35");
  const [scheduleSaved, setScheduleSaved] = useState(false);
  return (
    <>
      <Header
        eyebrow="ADAPTIVE WEEK"
        title="Your study plan"
        text="Prioritized around speaking fluency and writing development."
        action={
          <Button secondary onClick={() => setAdjusting((current) => !current)}>
            <CalendarDays size={15} /> Adjust schedule
          </Button>
        }
      />
      {adjusting && (
        <Card className="mb-4 p-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
            <fieldset>
              <legend className="mb-2 text-xs font-bold">Study days</legend>
              <div className="flex flex-wrap gap-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                  (day, index) => (
                    <label
                      key={day}
                      className="flex items-center gap-1.5 rounded-lg border border-[#dfe4e1] px-2.5 py-2 text-[10px]"
                    >
                      <input
                        type="checkbox"
                        defaultChecked={[0, 1, 2, 3, 5].includes(index)}
                      />
                      {day}
                    </label>
                  ),
                )}
              </div>
            </fieldset>
            <label className="text-xs font-bold">
              Session length
              <select
                value={sessionLength}
                onChange={(event) => setSessionLength(event.target.value)}
                className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-3 py-2.5"
              >
                <option value="25">25 minutes</option>
                <option value="35">35 minutes</option>
                <option value="45">45 minutes</option>
              </select>
            </label>
            <Button
              onClick={() => {
                setScheduleSaved(true);
                setAdjusting(false);
              }}
            >
              Save schedule
            </Button>
          </div>
        </Card>
      )}
      {scheduleSaved && (
        <p role="status" className="mb-4 text-xs font-bold text-[#2b7a68]">
          Schedule updated to {sessionLength}-minute sessions.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              August 24–30
            </h2>
            <span className="text-xs text-[#6f7d79]">3h 05m planned</span>
          </div>
          <div className="space-y-3">
            {plan.map((item) => (
              <div
                key={item.day}
                className={`grid grid-cols-[48px_1fr_auto] items-center gap-4 rounded-xl border p-3.5 ${item.current ? "border-[#a7c9bc] bg-[#eff6f2]" : "border-[#e7ebe8]"}`}
              >
                <div className="grid place-items-center rounded-lg bg-white py-2 text-center">
                  <small className="text-[8px] font-black tracking-wider text-[#87928f]">
                    {item.day}
                  </small>
                  <strong className="text-lg">{item.date}</strong>
                </div>
                <div>
                  <strong className="block text-sm">{item.title}</strong>
                  <span className="text-[10px] text-[#6f7d79]">
                    {item.meta}
                  </span>
                </div>
                {item.done ? (
                  <CheckCircle2 size={19} className="text-[#2b7a68]" />
                ) : item.current ? (
                  <Button onClick={() => go(item.screen)}>
                    <Play size={13} /> Start
                  </Button>
                ) : (
                  <button
                    onClick={() => go(item.screen)}
                    className="rounded-lg p-2 text-[#6f7d79] hover:bg-white"
                    aria-label={`Open ${item.title}`}
                  >
                    <ChevronRight size={17} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <p className="mb-2 text-[9px] font-black tracking-widest text-[#87928f]">
              PLAN LOGIC
            </p>
            <h3 className="font-bold">Why this week?</h3>
            <p className="mt-3 text-xs leading-5 text-[#6f7d79]">
              42% of your time targets speaking because fluency is the largest
              gap to your 115 goal. Reading appears as shorter maintenance
              sessions.
            </p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Gauge className="text-[#2b7a68]" size={22} />
              <div>
                <strong className="text-sm">Good workload</strong>
                <p className="m-0 text-[10px] text-[#6f7d79]">
                  6 hours/week · sustainable
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Learn({
  open,
  setOpen,
  go,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  go: (screen: Screen) => void;
}) {
  const [filter, setFilter] = useState("All lessons");
  const [selectedLesson, setSelectedLesson] = useState(lessons[0]);
  const filteredLessons = lessons.filter((lesson) => {
    if (filter === "All lessons") return true;
    if (filter === "Foundations") return lesson.level === "Foundation";
    if (filter === "Strategies") return lesson.level === "Strategy";
    return lesson.section === filter;
  });
  if (open)
    return (
      <>
        <button
          onClick={() => setOpen(false)}
          className="mb-5 flex items-center gap-2 text-xs font-bold text-[#52615d]"
        >
          <ArrowRight size={14} className="rotate-180" /> Back to lessons
        </button>
        <Header
          eyebrow={`${selectedLesson.section.toUpperCase()} · ${selectedLesson.level.toUpperCase()}`}
          title={selectedLesson.title}
          text={`Build a reliable method for ${selectedLesson.section.toLowerCase()} tasks.`}
        />
        <div className="grid gap-4 lg:grid-cols-[1fr_290px]">
          <Card className="space-y-7 p-6 sm:p-8">
            <LessonBlock number="01" title="Clear explanation">
              <p>{lessonDetail.explanation}</p>
            </LessonBlock>
            <LessonBlock number="02" title="What this measures">
              <p>{lessonDetail.measures}</p>
            </LessonBlock>
            <LessonBlock number="03" title="Worked example">
              <div className="rounded-xl bg-[#f1f6f2] p-4 text-sm leading-6">
                {lessonDetail.example}
              </div>
            </LessonBlock>
            <LessonBlock number="04" title="Step-by-step strategy">
              <ol className="space-y-3">
                {lessonDetail.strategy.map((item, index) => (
                  <li key={item} className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#174f47] text-[10px] font-bold text-white">
                      {index + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </LessonBlock>
            <LessonBlock number="05" title="Common mistakes">
              <ul className="space-y-2">
                {lessonDetail.mistakes.map((item) => (
                  <li key={item} className="flex gap-2">
                    <X size={15} className="mt-1 shrink-0 text-[#b66b43]" />
                    {item}
                  </li>
                ))}
              </ul>
            </LessonBlock>
            <LessonBlock number="06" title="Guided exercise">
              <p>
                Read the claim, name its limitation, then select the option that
                preserves both.
              </p>
              <Button onClick={() => go("practice")}>
                Begin guided exercise
              </Button>
            </LessonBlock>
            <LessonBlock number="07" title="Mastery check">
              <p>
                Answer five independent questions at standard difficulty. A
                score of 80% unlocks the advanced lesson.
              </p>
              <Button onClick={() => go("practice")}>
                Take mastery check <ArrowRight size={14} />
              </Button>
            </LessonBlock>
          </Card>
          <aside>
            <Card className="sticky top-24 p-5">
              <p className="text-[9px] font-black tracking-widest text-[#87928f]">
                LESSON PROGRESS
              </p>
              <div className="my-4 h-2 rounded-full bg-[#e9ece9]">
                <div className="h-full w-[72%] rounded-full bg-[#2b7a68]" />
              </div>
              <strong className="text-sm">6 of 8 parts</strong>
              <p className="mt-2 text-[10px] text-[#6f7d79]">
                Timing advice: reserve no more than 45 seconds for a first-pass
                main-idea item.
              </p>
            </Card>
          </aside>
        </div>
      </>
    );
  return (
    <>
      <Header
        eyebrow="COURSE LIBRARY"
        title="Learn the test deeply"
        text="Foundations, task strategies, and advanced score optimization."
        action={
          <div className="flex gap-2">
            <Button secondary onClick={() => setFilter("Foundations")}>
              Foundations
            </Button>
            <Button secondary onClick={() => setFilter("Strategies")}>
              Strategies
            </Button>
          </div>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          "All lessons",
          "Reading",
          "Listening",
          "Speaking",
          "Writing",
          "Vocabulary",
          "Grammar",
        ].map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            aria-pressed={filter === item}
            className={`rounded-full px-3 py-2 text-[10px] font-bold ${filter === item ? "bg-[#174f47] text-white" : "border border-[#dfe4e1] bg-white text-[#64716d]"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredLessons.map((lesson) => {
          const Icon = lesson.icon;
          return (
            <button
              key={lesson.title}
              onClick={() => {
                setSelectedLesson(lesson);
                setOpen(true);
              }}
              className="rounded-2xl border border-[#e2e7e3] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span
                className={`mb-5 grid h-10 w-10 place-items-center rounded-xl ${sectionColor(lesson.section)}`}
              >
                <Icon size={19} />
              </span>
              <span className="mb-2 block text-[9px] font-black uppercase tracking-wider text-[#87928f]">
                {lesson.section} · {lesson.level}
              </span>
              <strong className="block font-[family-name:var(--font-display)] text-base">
                {lesson.title}
              </strong>
              <div className="mt-5 flex items-center gap-3">
                <div className="h-1.5 flex-1 rounded-full bg-[#edf0ed]">
                  <div
                    className="h-full rounded-full bg-[#2b7a68]"
                    style={{ width: `${lesson.progress}%` }}
                  />
                </div>
                <small className="text-[9px] text-[#7b8783]">
                  {lesson.minutes} min
                </small>
              </div>
            </button>
          );
        })}
        {filteredLessons.length === 0 && (
          <Card className="p-6 sm:col-span-2 lg:col-span-3">
            <h2 className="text-sm font-bold">
              More lessons are being prepared
            </h2>
            <p className="mt-2 text-xs text-[#6f7d79]">
              No {filter.toLowerCase()} lesson matches this library view yet.
            </p>
            <Button secondary onClick={() => setFilter("All lessons")}>
              Show all lessons
            </Button>
          </Card>
        )}
      </div>
    </>
  );
}
function LessonBlock({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="text-sm leading-6 text-[#596662]">
      <div className="mb-3 flex items-center gap-3">
        <span className="text-[9px] font-black text-[#2b7a68]">{number}</span>
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#1f2b2a]">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function Practice({
  choice,
  setChoice,
  submitted,
  setSubmitted,
  writing,
  setWriting,
  writingStatus,
  setWritingStatus,
  evaluation,
  submitWriting,
}: {
  choice: number | null;
  setChoice: (value: number | null) => void;
  submitted: boolean;
  setSubmitted: (value: boolean) => void;
  writing: string;
  setWriting: (value: string) => void;
  writingStatus: string;
  setWritingStatus: (value: string) => void;
  evaluation: WritingEvaluation | null;
  submitWriting: () => void;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sessionLength, setSessionLength] = useState("10");
  const [source, setSource] = useState("New + missed");
  const [difficulty, setDifficulty] = useState("Adaptive");
  return (
    <>
      <Header
        eyebrow="ADAPTIVE PRACTICE"
        title="Targeted skill practice"
        text="Choose objective practice or submit a longer response for evidence-based feedback."
        action={
          <Button
            secondary
            onClick={() => setFiltersOpen((current) => !current)}
          >
            <Settings size={14} /> Filters
          </Button>
        }
      />
      {filtersOpen && (
        <Card className="mb-4 grid gap-3 p-5 sm:grid-cols-3">
          <label className="text-xs font-bold">
            Session length
            <select
              value={sessionLength}
              onChange={(event) => setSessionLength(event.target.value)}
              className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-3 py-2.5"
            >
              <option value="5">5 minutes</option>
              <option value="10">10 minutes</option>
              <option value="20">20 minutes</option>
            </select>
          </label>
          <label className="text-xs font-bold">
            Question source
            <select
              value={source}
              onChange={(event) => setSource(event.target.value)}
              className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-3 py-2.5"
            >
              <option>New + missed</option>
              <option>Missed only</option>
              <option>New only</option>
            </select>
          </label>
          <label className="text-xs font-bold">
            Difficulty
            <select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-3 py-2.5"
            >
              <option>Adaptive</option>
              <option>Foundation</option>
              <option>Advanced</option>
            </select>
          </label>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="p-5 sm:p-8">
          <div className="mb-5 flex items-center justify-between text-[10px] font-bold text-[#6f7d79]">
            <span>READING · QUESTION 3 OF 10</span>
            <span className="rounded-full bg-[#edf3ef] px-2 py-1 text-[#2b7a68]">
              Main idea
            </span>
          </div>
          <div className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7 text-[#3e4c48]">
            {practiceQuestion.passage}
          </div>
          <h2 className="mb-4 mt-6 font-[family-name:var(--font-display)] text-lg font-bold">
            {practiceQuestion.prompt}
          </h2>
          <div className="space-y-2.5">
            {practiceQuestion.options.map((option, index) => {
              const correct = submitted && index === practiceQuestion.answer;
              const wrong =
                submitted &&
                choice === index &&
                index !== practiceQuestion.answer;
              return (
                <button
                  disabled={submitted}
                  onClick={() => setChoice(index)}
                  key={option}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs leading-5 ${correct ? "border-emerald-400 bg-emerald-50" : wrong ? "border-red-300 bg-red-50" : choice === index ? "border-[#5b8e7e] bg-[#f0f7f3]" : "border-[#e1e6e3] bg-white hover:border-[#b9c8c2]"}`}
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-current text-[10px] font-bold">
                    {String.fromCharCode(65 + index)}
                  </span>
                  {option}
                  {correct && (
                    <Check
                      size={16}
                      className="ml-auto shrink-0 text-emerald-700"
                    />
                  )}
                </button>
              );
            })}
          </div>
          {!submitted ? (
            <div className="mt-6 flex justify-end">
              <Button
                disabled={choice === null}
                onClick={() => setSubmitted(true)}
              >
                Submit answer
              </Button>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-[#d7e6de] bg-[#f0f7f3] p-4">
              <div className="flex items-center gap-2 font-bold text-[#1d604f]">
                <CheckCircle2 size={18} />
                {choice === practiceQuestion.answer
                  ? "Correct"
                  : "Review this distinction"}
              </div>
              <p className="mb-2 mt-2 text-xs leading-5 text-[#52645e]">
                The passage presents benefits, then qualifies them with three
                planning conditions. The correct option preserves both parts. A
                is absolute, C invents a claim, and D contradicts the passage.
              </p>
              <p className="mb-4 text-[10px] font-bold text-[#6f7d79]">
                Skill: main idea · Difficulty: standard · Raw accuracy:{" "}
                {choice === practiceQuestion.answer ? "100%" : "0%"} (not a
                TOEFL score)
              </p>
              <Button
                onClick={() => {
                  setChoice(null);
                  setSubmitted(false);
                }}
              >
                Next adaptive question <ArrowRight size={13} />
              </Button>
            </div>
          )}
        </Card>
        <aside className="space-y-4">
          <Card className="p-5">
            <p className="text-[9px] font-black tracking-widest text-[#87928f]">
              SESSION SETTINGS
            </p>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#6f7d79]">Length</dt>
                <dd className="font-bold">{sessionLength} min</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6f7d79]">Source</dt>
                <dd className="font-bold">{source}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6f7d79]">Difficulty</dt>
                <dd className="font-bold">{difficulty}</dd>
              </div>
            </dl>
          </Card>
          <Card className="p-5">
            <Lightbulb size={20} className="text-[#b66b43]" />
            <h3 className="mb-2 mt-3 text-sm font-bold">Strategy reminder</h3>
            <p className="m-0 text-xs leading-5 text-[#6f7d79]">
              A strong main-idea answer matches the passage’s scope and keeps
              important qualifications.
            </p>
          </Card>
        </aside>
      </div>
      <Card className="mt-4 p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <p className="mb-2 text-[9px] font-black tracking-widest text-[#87928f]">
              WRITING PRACTICE · EMAIL
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              Request an alternate office-hour time
            </h2>
            <p className="mt-2 text-xs text-[#6f7d79]">
              Explain the conflict, propose an alternative, and maintain an
              appropriate tone.
            </p>
          </div>
          <div className="text-right text-[10px] text-[#6f7d79]">
            <strong className="block text-[#2b7a68]">{writingStatus}</strong>
            {writing.trim() ? writing.trim().split(/\s+/).length : 0} words
          </div>
        </div>
        <textarea
          value={writing}
          onChange={(event) => {
            setWriting(event.target.value);
            setWritingStatus("Saving…");
          }}
          spellCheck={true}
          className="mt-5 min-h-44 w-full rounded-xl border border-[#dfe4e1] bg-[#fbfcfa] p-4 text-sm leading-6 outline-none focus:border-[#6a9789]"
          placeholder="Dear Professor…"
        />
        <div className="mt-4 flex justify-end">
          <Button onClick={submitWriting}>Submit for feedback</Button>
        </div>
        {evaluation && (
          <div className="mt-5 rounded-xl border border-[#d8e4de] bg-[#f5f8f6] p-5">
            <div className="flex justify-between">
              <div>
                <span className="text-[9px] font-black tracking-widest text-[#87928f]">
                  UNOFFICIAL WRITING ESTIMATE
                </span>
                <strong className="mt-1 block text-3xl">
                  {evaluation.estimatedSectionScore}
                  <small className="text-xs text-[#6f7d79]">/30</small>
                </strong>
              </div>
              <span className="text-[10px] text-[#6f7d79]">
                Range {evaluation.confidenceRange.minimum}–
                {evaluation.confidenceRange.maximum}
              </span>
            </div>
            <h3 className="mb-1 mt-4 text-sm font-bold">Repeated pattern</h3>
            <p className="text-xs text-[#596662]">
              {evaluation.repeatedPatterns[0]}
            </p>
            <h3 className="mb-1 mt-4 text-sm font-bold">
              Revision preserving your ideas
            </h3>
            <p className="text-xs leading-5 text-[#596662]">
              {evaluation.revisedVersion}
            </p>
            <p className="mb-0 text-[9px] text-[#87928f]">
              {evaluation.disclaimer}
            </p>
          </div>
        )}
      </Card>
    </>
  );
}

function MockTests({
  active,
  setActive,
  seconds,
  setSeconds,
  extendedTime,
}: {
  active: boolean;
  setActive: (value: boolean) => void;
  seconds: number;
  setSeconds: (value: number) => void;
  extendedTime: boolean;
}) {
  if (active)
    return (
      <>
        <Header
          eyebrow="STRICT SIMULATION"
          title="Daily mini-test"
          text="Reading · Question 2 of 12"
          action={
            <div className="rounded-xl bg-[#202d2a] px-4 py-3 font-mono text-lg font-bold text-white">
              {formatTime(seconds)}
            </div>
          }
        />
        <Card className="mx-auto max-w-3xl p-6 sm:p-9">
          <div className="mb-5 flex items-center gap-2 text-xs font-bold text-red-700">
            <LockKeyhole size={16} /> Tutor and explanations are disabled until
            submission.
          </div>
          <div className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7">
            A university archive recently digitized a collection of local
            newspapers. Although optical character recognition made the
            collection searchable, curators still review pages with unusual
            layouts because automated systems can misread columns and captions.
          </div>
          <h2 className="my-6 font-[family-name:var(--font-display)] text-lg font-bold">
            Why do curators review some digitized pages?
          </h2>
          {[
            "To remove all newspaper captions",
            "To correct likely recognition errors",
            "To replace searchable text with images",
            "To reorganize the original page layouts",
          ].map((option, index) => (
            <label
              key={option}
              className="mb-2 flex cursor-pointer gap-3 rounded-xl border border-[#e2e7e3] p-4 text-xs"
            >
              <input type="radio" name="mock" value={index} />
              {option}
            </label>
          ))}
          <div className="mt-6 flex justify-between">
            <span className="text-[10px] text-[#6f7d79]">
              Autosaved just now
            </span>
            <Button
              onClick={() => {
                if (
                  window.confirm(
                    "Submit this mini-test now? You will not be able to change your answers.",
                  )
                ) {
                  setActive(false);
                  setSeconds(15 * 60);
                }
              }}
            >
              Submit test
            </Button>
          </div>
        </Card>
      </>
    );
  const tests = [
    {
      title: "Daily mini-test",
      time: 15,
      items: 12,
      desc: "A focused check across current weaknesses.",
    },
    {
      title: "Half-length simulation",
      time: 60,
      items: 56,
      desc: "All four sections in a compact format.",
    },
    {
      title: "Full 2026 simulation",
      time: 120,
      items: 120,
      desc: "Complete adaptive test with strict conditions.",
    },
  ];
  return (
    <>
      <Header
        eyebrow="TEST SIMULATOR"
        title="Practice under pressure"
        text="Configurable simulations based on the January 2026 TOEFL iBT structure."
      />
      <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
        <strong>Use a desktop or laptop for complete mock tests.</strong> Item
        counts and timing are approximate because the live test is adaptive. All
        score reports are unofficial estimates.
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {tests.map((test, index) => (
          <Card key={test.title} className="p-6">
            <span className="mb-5 grid h-10 w-10 place-items-center rounded-xl bg-[#e4f1eb] text-[#174f47]">
              {index === 2 ? <ShieldCheck size={19} /> : <Clock3 size={19} />}
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              {test.title}
            </h2>
            <p className="my-3 text-xs leading-5 text-[#6f7d79]">{test.desc}</p>
            <div className="mb-5 flex gap-4 text-[10px] font-bold text-[#52615d]">
              <span>
                {Math.round(test.time * (extendedTime ? 1.25 : 1))} min
              </span>
              <span>≈ {test.items} items</span>
            </div>
            <Button
              onClick={() => {
                setSeconds(
                  Math.round(test.time * 60 * (extendedTime ? 1.25 : 1)),
                );
                setActive(true);
              }}
            >
              <Play size={13} /> Start strict mode
            </Button>
          </Card>
        ))}
      </div>
      <Card className="mt-4 p-6">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
          Strict mode safeguards
        </h2>
        <div className="mt-4 grid gap-3 text-xs text-[#596662] sm:grid-cols-2 lg:grid-cols-4">
          {[
            "Automatic progression",
            "No speaking re-records",
            "No writing assistance",
            "Refresh recovery & autosave",
          ].map((item) => (
            <span key={item} className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-[#2b7a68]" />
              {item}
            </span>
          ))}
        </div>
      </Card>
    </>
  );
}

function SpeakingStudio({ signedIn }: { signedIn: boolean }) {
  const [consent, setConsent] = useState(false);
  const [micState, setMicState] = useState<
    "idle" | "ready" | "recording" | "recorded" | "error"
  >("idle");
  const [micError, setMicError] = useState("");
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [audioUrl, setAudioUrl] = useState("");
  const [transcript, setTranscript] = useState("");
  const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [transcriptMode, setTranscriptMode] = useState<
    "idle" | "loading" | "demo" | "provider"
  >("idle");
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);
  const started = useRef(0);
  const reference = "She asked me to text her before six o’clock.";
  const playReference = () => {
    if (!("speechSynthesis" in window)) {
      setMicError("Text-to-speech is unavailable in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(reference);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  };
  const testMic = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !("MediaRecorder" in window)) {
      setMicError(
        "This browser does not support microphone recording. Try a current desktop browser.",
      );
      setMicState("error");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let frames = 0;
      const read = () => {
        analyser.getByteFrequencyData(data);
        setLevel(
          Math.min(
            100,
            Math.round(
              (data.reduce((sum, value) => sum + value, 0) / data.length) * 1.8,
            ),
          ),
        );
        frames += 1;
        if (frames < 150) requestAnimationFrame(read);
        else {
          stream.getTracks().forEach((track) => track.stop());
          void context.close();
          setLevel(0);
        }
      };
      read();
      setMicState("ready");
      setMicError("");
    } catch (reason) {
      setMicError(
        reason instanceof DOMException && reason.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow microphone access in browser settings and try again."
          : "We could not start the microphone. Check your input device.",
      );
      setMicState("error");
    }
  };
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      chunks.current = [];
      const next = new MediaRecorder(stream);
      recorder.current = next;
      next.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data);
      };
      next.onstop = async () => {
        const blob = new Blob(chunks.current, {
          type: next.mimeType || "audio/webm",
        });
        if (blob.size < 500) {
          setMicError(
            "The recording appears silent or too short. Please try again.",
          );
          setMicState("error");
          return;
        }
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        setMicState("recorded");
        setTranscript("");
        setTranscriptMode("loading");
        stream.getTracks().forEach((track) => track.stop());
        const transcriptionForm = new FormData();
        transcriptionForm.append("audio", blob, "response.webm");
        transcriptionForm.append("expectedText", reference);
        try {
          const response = await fetch("/api/transcribe", {
            method: "POST",
            body: transcriptionForm,
          });
          const data = (await response.json()) as {
            transcript?: string;
            mode?: "demo" | "provider";
            error?: string;
          };
          if (!response.ok || !data.transcript)
            throw new Error(data.error ?? "Transcription failed.");
          setTranscript(data.transcript);
          setTranscriptMode(data.mode ?? "provider");
        } catch (reason) {
          setMicError(
            reason instanceof Error ? reason.message : "Transcription failed.",
          );
          setTranscriptMode("idle");
        }
        if (consent && signedIn) {
          const form = new FormData();
          form.append("audio", blob, "response.webm");
          form.append("durationMs", String(Date.now() - started.current));
          form.append("consent", "true");
          void fetch("/api/recordings", { method: "POST", body: form });
        }
      };
      started.current = Date.now();
      setElapsed(0);
      next.start(250);
      setMicState("recording");
      timer.current = window.setInterval(
        () => setElapsed(Math.floor((Date.now() - started.current) / 1000)),
        250,
      );
    } catch {
      setMicError(
        "Recording could not start. Check microphone permission and your selected input.",
      );
      setMicState("error");
    }
  };
  const stop = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
    if (timer.current) window.clearInterval(timer.current);
  };
  const evaluate = async () => {
    setEvaluating(true);
    setMicError("");
    try {
      const response = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "speaking",
          transcript,
          taskType: "Listen and Repeat",
          prompt: reference,
        }),
      });
      const data = (await response.json()) as {
        evaluation?: SpeakingEvaluation;
        error?: string;
      };
      if (!response.ok || !data.evaluation)
        throw new Error(data.error ?? "Evaluation failed");
      setEvaluation(data.evaluation);
    } catch (reason) {
      setMicError(
        reason instanceof Error ? reason.message : "Evaluation failed.",
      );
    } finally {
      setEvaluating(false);
    }
  };
  return (
    <>
      <Header
        eyebrow="SPEAKING STUDIO"
        title="Listen & Repeat"
        text="Train intelligibility, rhythm, stress, and response completeness."
        action={
          <span className="rounded-full bg-[#edf3ef] px-3 py-2 text-[10px] font-bold text-[#2b7a68]">
            Practice mode · Re-recording allowed
          </span>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="p-6 sm:p-8">
          <div className="mb-5 rounded-xl bg-[#f6f7f4] p-5 text-center">
            <p className="mb-4 text-xs text-[#6f7d79]">
              Listen once, then repeat the sentence. The text stays hidden until
              submission.
            </p>
            <Button onClick={playReference}>
              <Volume2 size={16} /> Play sentence
            </Button>
          </div>
          <div className="rounded-xl border border-[#e2e7e3] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <strong className="text-sm">Microphone input</strong>
                <p className="m-0 text-[10px] text-[#6f7d79]">
                  {micState === "recording"
                    ? `Recording · ${formatTime(elapsed)}`
                    : micState === "recorded"
                      ? "Response captured"
                      : micState === "ready"
                        ? "Microphone is ready"
                        : "Run a quick test before recording"}
                </p>
              </div>
              <span
                className={`h-2.5 w-2.5 rounded-full ${micState === "recording" ? "animate-pulse bg-red-500" : micState === "ready" || micState === "recorded" ? "bg-emerald-500" : "bg-stone-300"}`}
              />
            </div>
            <div
              className="mb-5 h-2 overflow-hidden rounded-full bg-[#edf0ed]"
              aria-label={`Input level ${level} percent`}
            >
              <div
                className="h-full bg-[#2b7a68] transition-all"
                style={{ width: `${level}%` }}
              />
            </div>
            {micState === "idle" || micState === "error" ? (
              <Button secondary onClick={testMic}>
                <Gauge size={14} /> Test microphone
              </Button>
            ) : micState === "recording" ? (
              <Button onClick={stop}>
                <Square size={14} /> Stop recording
              </Button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button onClick={start}>
                  <Mic2 size={14} />{" "}
                  {micState === "recorded" ? "Re-record" : "Start recording"}
                </Button>
                {audioUrl && (
                  <audio controls src={audioUrl} className="h-10 max-w-full" />
                )}
                {audioUrl && (
                  <button
                    onClick={() => {
                      URL.revokeObjectURL(audioUrl);
                      setAudioUrl("");
                      setTranscript("");
                      setEvaluation(null);
                      setTranscriptMode("idle");
                      setMicState("ready");
                    }}
                    className="rounded-lg p-2 text-[#6f7d79]"
                    aria-label="Discard recording"
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            )}{" "}
            {micError && (
              <p role="alert" className="mb-0 mt-3 text-xs text-red-700">
                {micError}
              </p>
            )}
          </div>
          <label className="mt-4 flex items-start gap-3 rounded-xl border border-[#e3e6e3] bg-[#fbfcfa] p-4 text-[10px] leading-4 text-[#596662]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5"
            />
            <span>
              <strong className="block text-[#1f2b2a]">
                Store this recording securely
              </strong>
              I consent to saving this voice recording for my review. It will
              not be used for model training without separate consent, and I can
              delete it at any time.
            </span>
          </label>
          {audioUrl && (
            <div className="mt-5 rounded-xl bg-[#eff6f2] p-4">
              <p className="mb-2 text-[9px] font-black tracking-widest text-[#648078]">
                AUTOMATIC TRANSCRIPT{" "}
                {transcriptMode === "demo" ? "· DEMO PROVIDER" : ""}
              </p>
              <p className="mb-3 text-sm">
                {transcriptMode === "loading"
                  ? "Transcribing securely…"
                  : transcript}
              </p>
              <Button disabled={evaluating || !transcript} onClick={evaluate}>
                {evaluating ? "Evaluating…" : "Get speaking feedback"}
              </Button>
            </div>
          )}
          {evaluation && <EvaluationPanel evaluation={evaluation} />}
        </Card>
        <aside className="space-y-4">
          <Card className="p-5">
            <p className="text-[9px] font-black tracking-widest text-[#87928f]">
              BEFORE YOU BEGIN
            </p>
            <div className="mt-4 space-y-3 text-xs text-[#596662]">
              {[
                "Use headphones if possible",
                "Choose a quiet room",
                "Speak naturally—not with a “native” accent",
                "Stay 15–25 cm from the microphone",
              ].map((item) => (
                <span key={item} className="flex gap-2">
                  <CheckCircle2 size={15} className="shrink-0 text-[#2b7a68]" />
                  {item}
                </span>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <ShieldCheck size={20} className="text-[#2b7a68]" />
            <h3 className="mb-2 mt-3 text-sm font-bold">Fair scoring</h3>
            <p className="m-0 text-xs leading-5 text-[#6f7d79]">
              Accent alone never reduces your result. Feedback focuses on
              intelligibility and communication.
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}
function EvaluationPanel({ evaluation }: { evaluation: SpeakingEvaluation }) {
  return (
    <div className="mt-5 rounded-xl border border-[#d8e4de] p-5">
      <div className="flex items-end justify-between">
        <div>
          <p className="mb-1 text-[9px] font-black tracking-widest text-[#87928f]">
            UNOFFICIAL ESTIMATE
          </p>
          <strong className="font-[family-name:var(--font-display)] text-3xl">
            {evaluation.estimatedSectionScore}
            <small className="text-xs text-[#6f7d79]">/30</small>
          </strong>
        </div>
        <span className="text-[10px] text-[#6f7d79]">
          Range {evaluation.confidenceRange.minimum}–
          {evaluation.confidenceRange.maximum}
        </span>
      </div>
      <div className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Object.entries(evaluation.dimensionScores).map(([name, value]) => (
          <div key={name} className="rounded-lg bg-[#f6f7f4] p-3">
            <span className="block text-[9px] capitalize text-[#6f7d79]">
              {name.replace(/([A-Z])/g, " $1")}
            </span>
            <strong>{value.toFixed(1)}/5</strong>
          </div>
        ))}
      </div>
      <h3 className="text-sm font-bold">Priority improvement</h3>
      <p className="text-xs leading-5 text-[#596662]">
        {evaluation.priorityImprovements[0]}
      </p>
      <div className="rounded-lg bg-[#f3eee6] p-3 text-xs leading-5">
        <strong>Targeted follow-up · {evaluation.followUpDrill.title}</strong>
        <p className="m-0 mt-1">{evaluation.followUpDrill.instruction}</p>
      </div>
      <p className="mb-0 mt-4 text-[9px] text-[#87928f]">
        {evaluation.disclaimer}
      </p>
    </div>
  );
}

function Tutor({
  messages,
  input,
  setInput,
  ask,
  disabled,
}: {
  messages: Array<{ role: string; text: string }>;
  input: string;
  setInput: (value: string) => void;
  ask: () => void;
  disabled: boolean;
}) {
  return (
    <>
      <Header
        eyebrow="AI TUTOR"
        title="A precise coach, on demand"
        text="Grounded in your target, study plan, and recent mistakes."
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <Card className="flex min-h-[590px] flex-col p-5">
          <div className="flex-1 space-y-4 overflow-y-auto pr-1">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex ${message.role === "student" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-5 ${message.role === "student" ? "bg-[#174f47] text-white" : "bg-[#f1f4f1] text-[#46544f]"}`}
                >
                  {message.text}
                </div>
              </div>
            ))}
          </div>
          {disabled ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-xs font-bold text-red-700">
              <LockKeyhole size={16} /> Tutor is disabled during an active test.
            </div>
          ) : (
            <div className="mt-4 flex gap-2 border-t border-[#e2e7e3] pt-4">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    ask();
                  }
                }}
                placeholder="Ask about a question, grammar pattern, or strategy…"
                aria-label="Message the tutor"
                className="min-h-12 flex-1 resize-none rounded-xl border border-[#dfe4e1] bg-[#fbfcfa] px-4 py-3 text-xs outline-none focus:border-[#6a9789]"
              />
              <Button onClick={ask}>
                <ArrowRight size={16} />
              </Button>
            </div>
          )}
        </Card>
        <aside className="space-y-4">
          <Card className="p-5">
            <p className="text-[9px] font-black tracking-widest text-[#87928f]">
              CURRENT CONTEXT
            </p>
            <div className="mt-4 space-y-3 text-xs">
              <p className="m-0 flex justify-between">
                <span className="text-[#6f7d79]">Target</span>
                <strong>115/120</strong>
              </p>
              <p className="m-0 flex justify-between">
                <span className="text-[#6f7d79]">Weakest area</span>
                <strong>Speaking</strong>
              </p>
              <p className="m-0 flex justify-between">
                <span className="text-[#6f7d79]">Recent pattern</span>
                <strong>Pacing</strong>
              </p>
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold">Try asking</h3>
            {[
              "Explain my last reading mistake",
              "Give me a 5-minute fluency drill",
              "Review my email opening",
              "Summarize this week",
            ].map((prompt) => (
              <button
                key={prompt}
                onClick={() => setInput(prompt)}
                className="mb-2 w-full rounded-lg border border-[#e2e7e3] p-2.5 text-left text-[10px] hover:bg-[#f5f7f4]"
              >
                {prompt}
              </button>
            ))}
          </Card>
        </aside>
      </div>
    </>
  );
}

function MistakeNotebook({ go }: { go: (screen: Screen) => void }) {
  const [filter, setFilter] = useState("All");
  const [reviewTitle, setReviewTitle] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState<string[]>([]);
  const visibleMistakes = mistakes.filter((mistake) => {
    if (filter === "All") return true;
    if (filter === "Due now") return mistake.due === "Today";
    return mistake.section === filter;
  });
  return (
    <>
      <Header
        eyebrow="SPACED REVIEW"
        title="Mistake notebook"
        text="Turn recurring errors into durable skills."
        action={
          <Button onClick={() => go("practice")}>
            <RotateCcw size={14} /> Practice my mistakes
          </Button>
        }
      />
      <div className="mb-5 flex gap-2">
        {["All", "Due now", "Reading", "Speaking", "Writing"].map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            aria-pressed={filter === item}
            className={`rounded-full px-3 py-2 text-[10px] font-bold ${filter === item ? "bg-[#174f47] text-white" : "border border-[#dfe4e1] bg-white"}`}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {visibleMistakes.map((mistake) => (
          <Card key={mistake.title} className="p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="flex gap-4">
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${sectionColor(mistake.section)}`}
                >
                  <Brain size={18} />
                </span>
                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <strong className="text-sm">{mistake.title}</strong>
                    <span className="rounded-full bg-[#f1f3f1] px-2 py-0.5 text-[8px] font-bold text-[#6f7d79]">
                      {mistake.skill}
                    </span>
                  </div>
                  <p className="mb-1 text-[10px] text-[#a14e45]">
                    Your response: {mistake.response}
                  </p>
                  <p className="m-0 text-[10px] text-[#2b7a68]">
                    Better: {mistake.correct}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-[9px] text-[#6f7d79]">
                  Due {mistake.due}
                </span>
                {reviewed.includes(mistake.title) ? (
                  <span className="flex items-center gap-1 text-[10px] font-bold text-[#2b7a68]">
                    <CheckCircle2 size={14} /> Reviewed
                  </span>
                ) : (
                  <Button
                    secondary
                    onClick={() =>
                      setReviewTitle((current) =>
                        current === mistake.title ? null : mistake.title,
                      )
                    }
                  >
                    Review
                  </Button>
                )}
              </div>
            </div>
            {reviewTitle === mistake.title && (
              <div className="mt-4 rounded-xl bg-[#f6f7f4] p-4 text-xs leading-5 text-[#596662]">
                <strong className="block text-[#1f2b2a]">Recall check</strong>
                <p className="my-2">
                  Say or write the improved version once without looking, then
                  compare it with:
                </p>
                <p className="rounded-lg bg-white p-3 font-medium text-[#2b7a68]">
                  {mistake.correct}
                </p>
                <Button
                  onClick={() => {
                    setReviewed((current) => [...current, mistake.title]);
                    setReviewTitle(null);
                  }}
                >
                  Mark reviewed
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}

function Progress() {
  return (
    <>
      <Header
        eyebrow="PERFORMANCE ANALYTICS"
        title="Progress with context"
        text="Predicted performance, raw accuracy, pacing, and skill mastery are tracked separately."
      />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Predicted score", "106/120", "+10 since July"],
          ["Consistency", "86%", "5 of 6 planned"],
          ["Study time", "4h 20m", "this week"],
          ["Readiness", "82%", "on track"],
        ].map(([label, value, note]) => (
          <Card key={label} className="p-4">
            <span className="text-[9px] font-black tracking-wider text-[#87928f]">
              {label.toUpperCase()}
            </span>
            <strong className="my-2 block font-[family-name:var(--font-display)] text-2xl">
              {value}
            </strong>
            <small className="text-[9px] text-[#2b7a68]">{note}</small>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-5 font-[family-name:var(--font-display)] text-lg font-bold">
            Total score over time
          </h2>
          <div
            className="h-64"
            role="img"
            aria-label="Predicted total score increased from 96 in early July to 106 today"
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2b7a68" stopOpacity={0.26} />
                    <stop
                      offset="100%"
                      stopColor="#2b7a68"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#edf0ed" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 9 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[90, 120]}
                  tick={{ fontSize: 9 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#2b7a68"
                  strokeWidth={2.5}
                  fill="url(#scoreFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="mb-0 mt-3 text-[9px] text-[#87928f]">
            Unofficial estimates · Confidence ranges vary with evidence volume.
          </p>
        </Card>
        <Card className="p-5">
          <h2 className="mb-5 font-[family-name:var(--font-display)] text-lg font-bold">
            Raw accuracy by task type
          </h2>
          <div
            className="h-64"
            role="img"
            aria-label="Accuracy by task type ranges from 74 to 91 percent"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={accuracyData} layout="vertical">
                <CartesianGrid stroke="#edf0ed" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 9 }}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="task"
                  width={90}
                  tick={{ fontSize: 8 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="accuracy"
                  stroke="#b66b43"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mb-0 mt-3 text-[9px] text-[#87928f]">
            Accuracy is not a TOEFL score; it supports the prediction model.
          </p>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              Section improvement
            </h2>
            <span className="text-[10px] text-[#6f7d79]">
              0–30 estimated scale
            </span>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid stroke="#edf0ed" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 9 }} axisLine={false} />
                <YAxis
                  domain={[18, 30]}
                  tick={{ fontSize: 9 }}
                  axisLine={false}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line dataKey="reading" stroke="#2b7a68" strokeWidth={2} />
                <Line dataKey="listening" stroke="#4f6f9f" strokeWidth={2} />
                <Line dataKey="speaking" stroke="#b66b43" strokeWidth={2} />
                <Line dataKey="writing" stroke="#7b6193" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  );
}

function SettingsScreen({
  user,
  target,
  setTarget,
  setToast,
  setError,
  weeklyHours,
  setWeeklyHours,
  supportLanguage,
  setSupportLanguage,
  reducedMotion,
  setReducedMotion,
  highContrastCharts,
  setHighContrastCharts,
  extendedTimer,
  setExtendedTimer,
  largerText,
  setLargerText,
}: {
  user: Props["user"];
  target: number;
  setTarget: (value: number) => void;
  setToast: (value: string) => void;
  setError: (value: string) => void;
  weeklyHours: number;
  setWeeklyHours: (value: number) => void;
  supportLanguage: "english" | "english-portuguese";
  setSupportLanguage: (value: "english" | "english-portuguese") => void;
  reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
  highContrastCharts: boolean;
  setHighContrastCharts: (value: boolean) => void;
  extendedTimer: boolean;
  setExtendedTimer: (value: boolean) => void;
  largerText: boolean;
  setLargerText: (value: boolean) => void;
}) {
  const [saving, setSaving] = useState(false);
  const savePreferences = async () => {
    if (!Number.isInteger(target) || target < 0 || target > 120) {
      setError("Choose a TOEFL target score from 0 to 120.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          targetScore: target,
          weeklyHours,
          supportLanguage,
          reducedMotion,
          highContrastCharts,
          extendedTimer,
          largerText,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok)
        throw new Error(data.error ?? "Preferences could not be saved.");
      setToast("Study and accessibility preferences saved securely.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Preferences could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  };
  const exportData = async () => {
    try {
      const response = await fetch("/api/account");
      if (!response.ok) throw new Error("Sign in before exporting your data.");
      const blob = new Blob([JSON.stringify(await response.json(), null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "malus-toefl-coach-export.json";
      link.click();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Export failed.");
    }
  };
  const deleteAccount = async () => {
    if (
      !window.confirm(
        "Permanently delete your account data and all saved recordings? This cannot be undone.",
      )
    )
      return;
    const response = await fetch("/api/account", { method: "DELETE" });
    if (response.ok) setToast("Account data and recordings were deleted.");
    else setError("Deletion failed. Sign in and try again.");
  };
  return (
    <>
      <Header
        eyebrow="PREFERENCES & PRIVACY"
        title="Settings"
        text="Control your study goal, language support, accessibility, and data."
      />
      <div className="grid gap-4 lg:grid-cols-[1fr_330px]">
        <div className="space-y-4">
          <Card className="p-6">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              Study goal
            </h2>
            <label className="mt-5 block text-xs font-bold">
              Target score{" "}
              <span className="font-normal text-[#6f7d79]">(0–120)</span>
              <input
                type="number"
                min="0"
                max="120"
                value={target}
                onChange={(event) => setTarget(Number(event.target.value))}
                className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-[#fbfcfa] px-4 py-3"
              />
            </label>
            {target === 125 && (
              <p className="mt-3 text-xs text-red-700">
                The maximum supported TOEFL score is 120. Change the target to
                120, or confirm whether you are preparing for a different
                English exam.
              </p>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold">
                Explanation language
                <select
                  value={supportLanguage}
                  onChange={(event) =>
                    setSupportLanguage(
                      event.target.value as "english" | "english-portuguese",
                    )
                  }
                  className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-3 py-3"
                >
                  <option value="english-portuguese">
                    English + Portuguese support
                  </option>
                  <option value="english">English only</option>
                </select>
              </label>
              <label className="text-xs font-bold">
                Weekly study time
                <select
                  value={weeklyHours}
                  onChange={(event) =>
                    setWeeklyHours(Number(event.target.value))
                  }
                  className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-3 py-3"
                >
                  <option value="6">6 hours</option>
                  <option value="4">4 hours</option>
                  <option value="8">8 hours</option>
                </select>
              </label>
            </div>
            <Button disabled={saving} onClick={savePreferences}>
              {saving ? "Saving…" : "Save preferences"}
            </Button>
          </Card>
          <Card className="p-6">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              Accessibility
            </h2>
            <div className="mt-4 space-y-3">
              {[
                ["Reduced motion", reducedMotion, setReducedMotion],
                [
                  "High-contrast chart patterns",
                  highContrastCharts,
                  setHighContrastCharts,
                ],
                [
                  "Extended timer accommodation",
                  extendedTimer,
                  setExtendedTimer,
                ],
                ["Larger interface text", largerText, setLargerText],
              ].map(([item, checked, setter]) => (
                <label
                  key={String(item)}
                  className="flex items-center justify-between border-b border-[#edf0ed] py-2 text-xs"
                >
                  {String(item)}
                  <input
                    type="checkbox"
                    checked={Boolean(checked)}
                    onChange={(event) =>
                      (setter as (value: boolean) => void)(event.target.checked)
                    }
                  />
                </label>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              Your data
            </h2>
            <p className="mt-2 text-xs leading-5 text-[#6f7d79]">
              Export study history or permanently delete account data and stored
              audio.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button secondary onClick={exportData}>
                <Download size={14} /> Export data
              </Button>
              <button
                onClick={deleteAccount}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-xs font-extrabold text-red-700"
              >
                <Trash2 size={14} /> Delete account data
              </button>
            </div>
          </Card>
        </div>
        <aside>
          <Card className="p-5">
            <p className="text-[9px] font-black tracking-widest text-[#87928f]">
              ACCOUNT
            </p>
            <div className="mt-4 flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#efe8dc] text-xs font-bold">
                MI
              </span>
              <div>
                <strong className="block text-sm">
                  {user?.displayName ?? "Local preview"}
                </strong>
                <span className="text-[10px] text-[#6f7d79]">
                  {user?.email ?? "Sign in to sync progress"}
                </span>
              </div>
            </div>
            {user && (
              <a
                href="/signout-with-chatgpt?return_to=%2F"
                className="mt-4 block text-xs font-bold text-[#174f47]"
              >
                Sign out
              </a>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}

function Onboarding({
  step,
  setStep,
  target,
  setTarget,
  error,
  save,
}: {
  step: number;
  setStep: (value: number) => void;
  target: number;
  setTarget: (value: number) => void;
  error: string;
  save: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#174f47] text-lg font-bold text-white">
          M
        </span>
        <p className="mb-2 text-[10px] font-black tracking-widest text-[#87928f]">
          STEP {step} OF 3
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
          Build your starting plan
        </h1>
        <div className="mx-auto mt-4 h-1.5 max-w-xs rounded-full bg-[#e5e9e6]">
          <div
            className="h-full rounded-full bg-[#2b7a68]"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>
      <Card className="p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold">Your exam</h2>
              <p className="text-xs text-[#6f7d79]">
                This coach is configured for the TOEFL iBT format introduced in
                January 2026.
              </p>
            </div>
            <label className="flex items-center gap-3 rounded-xl border border-[#dfe4e1] p-4 text-sm font-bold">
              <input type="checkbox" defaultChecked /> I’m preparing for TOEFL
              iBT
            </label>
            <label className="block text-xs font-bold">
              Test date{" "}
              <span className="font-normal text-[#6f7d79]">(optional)</span>
              <input
                type="date"
                className="mt-2 block w-full rounded-xl border border-[#dfe4e1] px-4 py-3"
              />
            </label>
            <label className="block text-xs font-bold">
              Current English level
              <select className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-4 py-3">
                <option>Advanced (C1)</option>
                <option>Upper-intermediate (B2)</option>
                <option>Intermediate (B1)</option>
                <option>Not sure</option>
              </select>
            </label>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold">Your target and time</h2>
              <p className="text-xs text-[#6f7d79]">
                We’ll balance ambition with a sustainable weekly rhythm.
              </p>
            </div>
            <label className="block text-xs font-bold">
              Desired score (0–120)
              <input
                type="number"
                value={target}
                onChange={(event) => setTarget(Number(event.target.value))}
                className="mt-2 block w-full rounded-xl border border-[#dfe4e1] px-4 py-3 text-xl font-bold"
              />
            </label>
            <label className="block text-xs font-bold">
              Available study time
              <select className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-4 py-3">
                <option>6 hours per week</option>
                <option>4 hours per week</option>
                <option>8 hours per week</option>
              </select>
            </label>
            <fieldset>
              <legend className="mb-2 text-xs font-bold">Preferred days</legend>
              <div className="flex flex-wrap gap-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                  (day, index) => (
                    <label
                      key={day}
                      className={`grid h-10 w-12 cursor-pointer place-items-center rounded-lg border text-[10px] font-bold ${[0, 1, 2, 3, 5].includes(index) ? "border-[#7ca99a] bg-[#edf6f0]" : "border-[#dfe4e1]"}`}
                    >
                      <input
                        type="checkbox"
                        defaultChecked={[0, 1, 2, 3, 5].includes(index)}
                        className="sr-only"
                      />
                      {day}
                    </label>
                  ),
                )}
              </div>
            </fieldset>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold">How you learn best</h2>
              <p className="text-xs text-[#6f7d79]">
                You can change these preferences at any time.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold">
                Strongest skill
                <select className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-4 py-3">
                  <option>Listening</option>
                  <option>Reading</option>
                  <option>Speaking</option>
                  <option>Writing</option>
                </select>
              </label>
              <label className="text-xs font-bold">
                Weakest skill
                <select className="mt-2 block w-full rounded-xl border border-[#dfe4e1] bg-white px-4 py-3">
                  <option>Speaking</option>
                  <option>Reading</option>
                  <option>Listening</option>
                  <option>Writing</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-bold">
              Native language
              <input
                defaultValue="Portuguese"
                className="mt-2 block w-full rounded-xl border border-[#dfe4e1] px-4 py-3"
              />
            </label>
            <label className="flex items-center gap-3 rounded-xl border border-[#dfe4e1] p-4 text-xs">
              <input type="radio" name="language" defaultChecked />
              <span>
                <strong className="block">
                  English with Portuguese support
                </strong>
                Key explanations can include concise Portuguese help.
              </span>
            </label>
            <label className="flex items-center gap-3 rounded-xl border border-[#dfe4e1] p-4 text-xs">
              <input type="radio" name="language" />
              <span>
                <strong className="block">English only</strong>Keep the full
                learning experience in English.
              </span>
            </label>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-4 text-xs text-red-700">
            {error}
          </p>
        )}
        <div className="mt-7 flex justify-between">
          {step > 1 ? (
            <Button secondary onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : (
            <span />
          )}
          {step < 3 ? (
            <Button onClick={() => setStep(step + 1)}>
              Continue <ArrowRight size={14} />
            </Button>
          ) : (
            <Button onClick={save}>
              Create my plan <ArrowRight size={14} />
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function Diagnostic({
  step,
  setStep,
  done,
  setDone,
  go,
}: {
  step: number;
  setStep: (value: number) => void;
  done: boolean;
  setDone: (value: boolean) => void;
  go: (screen: Screen) => void;
}) {
  if (done)
    return (
      <div className="mx-auto max-w-4xl">
        <Header
          eyebrow="DIAGNOSTIC COMPLETE"
          title="Your baseline is ready"
          text="This estimate is approximate and becomes more precise as you practice."
        />
        <Card className="p-6 sm:p-8">
          <div className="grid gap-7 sm:grid-cols-[170px_1fr]">
            <div className="grid place-items-center rounded-2xl bg-[#eff6f2] p-6 text-center">
              <span className="text-[9px] font-black tracking-widest text-[#648078]">
                ESTIMATED TOTAL
              </span>
              <strong className="my-2 font-[family-name:var(--font-display)] text-5xl">
                106<small className="text-sm text-[#6f7d79]">/120</small>
              </strong>
              <span className="text-xs text-[#2b7a68]">Range 102–110</span>
            </div>
            <div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {scoreData.map((score) => (
                  <div
                    key={score.label}
                    className="rounded-xl border border-[#e2e7e3] p-3"
                  >
                    <span className="text-[9px] text-[#6f7d79]">
                      {score.label}
                    </span>
                    <strong className="block text-xl">{score.value}/30</strong>
                  </div>
                ))}
              </div>
              <p className="mb-0 mt-5 text-[10px] text-[#87928f]">
                Unofficial estimate · Not produced, reviewed, or endorsed by ETS
              </p>
            </div>
          </div>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-bold">Strongest abilities</h3>
              <ul className="space-y-2 text-xs text-[#596662]">
                <li>• Listening for speaker purpose</li>
                <li>• Reading main ideas with qualifications</li>
                <li>• Appropriate email register</li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold">Top priorities</h3>
              <ol className="space-y-2 text-xs text-[#596662]">
                <li>1. Speaking pace and transitions</li>
                <li>2. Academic discussion development</li>
                <li>3. Reading inference precision</li>
              </ol>
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button onClick={() => go("plan")}>
              View my personalized plan <ArrowRight size={14} />
            </Button>
          </div>
        </Card>
      </div>
    );
  if (step === 0)
    return (
      <div className="mx-auto max-w-3xl">
        <Header
          eyebrow="INITIAL ASSESSMENT"
          title="Find your true starting point"
          text="A focused sample across all four sections · Approximately 35 minutes"
        />
        <Card className="p-6 sm:p-8">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Reading", "8 items · 7 min"],
              ["Listening", "8 items · 8 min"],
              ["Writing", "3 items · 12 min"],
              ["Speaking", "4 items · 8 min"],
            ].map(([title, meta]) => (
              <div
                key={title}
                className="rounded-xl border border-[#e2e7e3] p-4"
              >
                <strong className="text-sm">{title}</strong>
                <span className="ml-2 text-[10px] text-[#6f7d79]">{meta}</span>
              </div>
            ))}
          </div>
          <p className="my-6 text-xs leading-5 text-[#6f7d79]">
            Use headphones and a microphone. You may take the diagnostic later,
            but the study plan will be less precise until it is complete.
          </p>
          <Button onClick={() => setStep(1)}>
            Begin diagnostic <ArrowRight size={14} />
          </Button>
        </Card>
      </div>
    );
  const sections = ["Reading", "Listening", "Writing", "Speaking"];
  const current = sections[Math.min(step - 1, 3)];
  return (
    <div className="mx-auto max-w-3xl">
      <Header
        eyebrow={`DIAGNOSTIC · ${current.toUpperCase()}`}
        title={`${current} sample`}
        text={`Section ${step} of 4 · Responses are autosaved.`}
      />
      <Card className="p-6 sm:p-8">
        <div className="mb-5 h-1.5 rounded-full bg-[#e8ece9]">
          <div
            className="h-full rounded-full bg-[#2b7a68]"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>
        <p className="rounded-xl bg-[#f6f7f4] p-5 text-sm leading-7">
          {current === "Speaking"
            ? "Listen to the prompt, then explain one change that would improve a university study space."
            : current === "Writing"
              ? "Write two or three sentences explaining why clear course schedules help students plan effectively."
              : "A campus program succeeded after coordinators adjusted its schedule based on student feedback."}
        </p>
        <h2 className="my-5 text-lg font-bold">
          {current === "Listening"
            ? "What is the speaker’s main purpose?"
            : current === "Reading"
              ? "What does the sentence imply about the program?"
              : "Prepare and submit your response."}
        </h2>
        {current === "Reading" || current === "Listening" ? (
          <div className="space-y-2">
            {[
              "To describe an adjustment that improved participation",
              "To argue that schedules never matter",
              "To criticize all student feedback",
              "To announce that the program ended",
            ].map((answer, index) => (
              <label
                key={answer}
                className="flex gap-3 rounded-xl border border-[#e2e7e3] p-4 text-xs"
              >
                <input
                  type="radio"
                  name="diagnostic"
                  defaultChecked={index === 0}
                />
                {answer}
              </label>
            ))}
          </div>
        ) : (
          <textarea
            className="min-h-36 w-full rounded-xl border border-[#dfe4e1] p-4 text-sm"
            placeholder="Your response…"
            defaultValue={
              current === "Speaking"
                ? "I would add more quiet areas because students need a place to focus between classes."
                : ""
            }
          />
        )}
        <div className="mt-6 flex justify-end">
          <Button
            onClick={() => (step === 4 ? setDone(true) : setStep(step + 1))}
          >
            {step === 4 ? "Finish diagnostic" : "Continue"}{" "}
            <ArrowRight size={14} />
          </Button>
        </div>
      </Card>
    </div>
  );
}
