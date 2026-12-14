// src/components/dashboardTour.tsx
//
// Guided "how to use the dashboard" tour. A modal card walks the coach through
// each area of the desktop dashboard; steps with a target switch to the right
// tab and spotlight that element (a fixed "hole" with a giant box-shadow, so it
// works regardless of the target's stacking context).
//
// Targets are found by `data-tour="<id>"` attributes in pages/dashboard.tsx.
// Opens automatically the first time a user lands on the dashboard; the "Tour"
// button in the dashboard header replays it.
import React, { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { TabKey } from "../hooks/useCoachDashboard";
import "./onboarding.css";

const SEEN_KEY_PREFIX = "ts-dashTour-v1";

export type TourStep<T extends string = TabKey> = {
  title: string;
  body: React.ReactNode;
  /** data-tour id to spotlight; omitted for centered intro/outro steps. */
  target?: string;
  /** Tab to switch to before spotlighting. */
  tab?: T;
};

export const DASHBOARD_TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to your dashboard",
    body: (
      <>
        This is where every session your athletes record ends up. Take a quick
        tour to see where things live — it takes under a minute, and you can
        skip anytime.
      </>
    ),
  },
  {
    title: "Your profile & program",
    target: "profile",
    body: (
      <>
        Your name, role and program at a glance. Use <strong>Edit Profile</strong> to
        update your details, and <strong>View Program</strong> to see your plan and
        coaching staff.
      </>
    ),
  },
  {
    title: "Three dashboard sections",
    target: "tabs",
    tab: "recent",
    body: (
      <>
        The dashboard is split into three tabs: <strong>Recent Session</strong>,{" "}
        <strong>Insights and Analysis</strong>, and <strong>Individual Athletes</strong>.
        We'll walk through each one.
      </>
    ),
  },
  {
    title: "Recent Session",
    target: "content",
    tab: "recent",
    body: (
      <>
        Your latest sessions, the strike heatmap from the bag, coaching insights,
        in-depth analysis for any athlete, and charts comparing athletes or teams
        week over week. Click a session to open it.
      </>
    ),
  },
  {
    title: "Insights and Analysis",
    target: "content",
    tab: "insights",
    body: (
      <>
        Program-wide leaderboards for strength, reaction time, accuracy and
        volume, plus who's improving most. Change the date range or metric from
        the card header; click an athlete to jump to their sessions.
      </>
    ),
  },
  {
    title: "Individual Athletes",
    target: "content",
    tab: "athletes",
    body: (
      <>
        Your full roster and teams. Filter by name, open an athlete to edit
        their details, and create or manage teams to group athletes together.
      </>
    ),
  },
  {
    title: "Quick actions",
    target: "actions",
    tab: "recent",
    body: (
      <>
        <strong>New Session</strong> connects to a bag and starts recording.{" "}
        <strong>Add Athlete</strong> creates a single athlete; admins can also{" "}
        <strong>Import Roster</strong> from a CSV.
      </>
    ),
  },
  {
    title: "You're all set",
    target: "tour-button",
    body: (
      <>
        That's the tour. You can replay it anytime with the <strong>Tour</strong>{" "}
        button here.
      </>
    ),
  },
];

function seenKey(userId: string | null | undefined, prefix = SEEN_KEY_PREFIX) {
  return `${prefix}:${userId ?? "anon"}`;
}

export function hasSeenDashboardTour(userId: string | null | undefined, prefix?: string): boolean {
  try {
    return localStorage.getItem(seenKey(userId, prefix)) === "1";
  } catch {
    return true; // storage blocked — don't nag on every visit
  }
}

function markDashboardTourSeen(userId: string | null | undefined, prefix?: string) {
  try {
    localStorage.setItem(seenKey(userId, prefix), "1");
  } catch {
    /* storage unavailable — nothing here is load-bearing */
  }
}

type Rect = { top: number; left: number; width: number; height: number };

const SPOT_PAD = 8;
const CARD_W = 360;
const CARD_H_GUESS = 250;

function measure(target: string | undefined): Rect | null {
  if (!target) return null;
  const el = document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  // Tab content can be thousands of px tall; clamp the spotlight to the
  // viewport so the card still has somewhere to sit.
  const top = Math.max(r.top - SPOT_PAD, 8);
  const bottom = Math.min(r.bottom + SPOT_PAD, window.innerHeight - 8);
  return {
    top,
    left: Math.max(r.left - SPOT_PAD, 8),
    width: Math.min(r.width + SPOT_PAD * 2, window.innerWidth - 16),
    height: Math.max(bottom - top, 40),
  };
}

// Small targets: the card sits below the spotlight, else above. Big targets
// (a whole tab's content) leave no room outside, so the card sits inside the
// spotlight's top-right corner, as in the design.
function cardPosition(rect: Rect): React.CSSProperties {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(CARD_W, vw - 32);
  const clampLeft = (x: number) => Math.min(Math.max(x, 16), vw - width - 16);
  if (rect.height > vh * 0.45) {
    return { top: Math.max(rect.top + 16, 16), left: clampLeft(rect.left + rect.width - width - 16) };
  }
  // Right-hand targets (the action buttons) get a right-aligned card.
  const alignRight = rect.left + rect.width / 2 > vw / 2;
  const left = clampLeft(alignRight ? rect.left + rect.width - width : rect.left);
  const roomBelow = vh - (rect.top + rect.height);
  if (roomBelow >= CARD_H_GUESS) return { top: rect.top + rect.height + 14, left };
  if (rect.top >= CARD_H_GUESS) return { bottom: vh - rect.top + 14, left };
  return { bottom: 24, left: "50%", transform: "translateX(-50%)" };
}

export interface DashboardTourProps<T extends string = TabKey> {
  open: boolean;
  onClose: () => void;
  setActiveTab: (tab: NoInfer<T>) => void;
  userId: string | null | undefined;
  /** Defaults to the coach dashboard's steps. */
  steps?: TourStep<T>[];
  /** localStorage key prefix for "seen"; pass one per page that has a tour. */
  storageKey?: string;
  /** Called when the tour ends, finished or skipped (after onClose). */
  onFinish?: () => void;
}

export function DashboardTour<T extends string = TabKey>({
  open, onClose, setActiveTab, userId, steps, storageKey, onFinish,
}: DashboardTourProps<T>) {
  const STEPS = (steps ?? DASHBOARD_TOUR_STEPS) as TourStep<T>[];
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const next = STEPS[step + 1];

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  const finish = useCallback(() => {
    markDashboardTourSeen(userId, storageKey);
    onClose();
    onFinish?.();
  }, [userId, storageKey, onClose, onFinish]);

  // Switch tab, scroll the target into view, then measure it. The tab content
  // remounts on switch, so measure on the next frame (and again after the
  // smooth scroll settles).
  useLayoutEffect(() => {
    if (!open) return;
    if (current.tab) setActiveTab(current.tab);
    setRect(null);
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (cancelled) return;
      const el = current.target
        ? document.querySelector<HTMLElement>(`[data-tour="${current.target}"]`)
        : null;
      if (el) {
        // Small targets go to the middle of the screen; tall ones (a whole
        // tab) to the top, with room left for a sticky app header.
        const tall = el.getBoundingClientRect().height > window.innerHeight * 0.45;
        el.style.scrollMarginTop = tall ? "96px" : "";
        el.scrollIntoView({ block: tall ? "start" : "center", behavior: "smooth" });
      }
      setRect(measure(current.target));
    });
    // Smooth scrolls can run long; measure again once they've surely ended.
    const settle = window.setTimeout(() => !cancelled && setRect(measure(current.target)), 450);
    const settleLate = window.setTimeout(() => !cancelled && setRect(measure(current.target)), 1000);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.clearTimeout(settleLate);
    };
  }, [open, step, current.tab, current.target, setActiveTab]);

  useEffect(() => {
    if (!open) return;
    const remeasure = () => setRect(measure(current.target));
    window.addEventListener("resize", remeasure);
    window.addEventListener("scroll", remeasure, true);
    window.addEventListener("scrollend", remeasure, true);
    return () => {
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("scroll", remeasure, true);
      window.removeEventListener("scrollend", remeasure, true);
    };
  }, [open, current.target]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight") setStep((s) => Math.min(s + 1, STEPS.length - 1));
      else if (e.key === "ArrowLeft") setStep((s) => Math.max(s - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish, STEPS.length]);

  if (!open) return null;

  // A target-less step is the centred welcome card (or a centred note).
  const isWelcome = !current.target && step === 0;
  // "Next: Insights and Analysis" when the next step changes tab.
  const nextLabel = isLast
    ? "Finish"
    : next && next.tab && next.tab !== current.tab && next.target === "content"
      ? `Next: ${next.title}`
      : "Next";

  const dots = (
    <div className="tsob-dots" aria-hidden="true">
      {STEPS.map((_, i) => (
        <span key={i} className={`tsob-dot${i === step ? " isCurrent" : i < step ? " isDone" : ""}`} />
      ))}
    </div>
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ts-tour-title"
      style={{ position: "fixed", inset: 0, zIndex: 1000 }}
    >
      {/* Backdrop: a spotlight hole when there's a target, a plain dim otherwise.
          Clicks are swallowed so the dashboard can't be used mid-tour. */}
      {rect ? (
        <div className="tsob-spot" aria-hidden="true" style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} />
      ) : (
        <div aria-hidden="true" style={{ position: "fixed", inset: 0, background: "var(--tsob-dim)", backdropFilter: "blur(2px)" }} />
      )}
      <div style={{ position: "fixed", inset: 0 }} />

      {isWelcome ? (
        <div
          key={step}
          className="tsob-tourCard tsob-welcome"
          style={{ top: "50%", left: "50%", transform: "translate(-50%, -50%)" }}
        >
          <span className="tsob-welcomeIcon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="14" rx="3" />
              <path d="M7 14l3-4 3 3 4-5" />
              <path d="M8 21h8" />
            </svg>
          </span>
          <span className="tsob-kicker">Step 1 of {STEPS.length} · under a minute</span>
          <h2 id="ts-tour-title">{current.title}</h2>
          <div className="tsob-tourBody">{current.body}</div>
          <div style={{ display: "flex", gap: 10, paddingTop: 6 }}>
            <button type="button" className="tsob-btn" onClick={finish}>Maybe later</button>
            <button type="button" className="tsob-btn tsob-btnPrimary" autoFocus onClick={() => setStep(1)}>
              Start the tour
            </button>
          </div>
        </div>
      ) : (
        <div
          key={step}
          className="tsob-tourCard"
          style={rect ? cardPosition(rect) : { top: "50%", left: "50%", transform: "translate(-50%, -50%)" }}
        >
          <div className="tsob-tourHead">
            <span className="tsob-kicker">Step {step + 1} of {STEPS.length}</span>
            {!isLast && <button type="button" className="tsob-btnText" onClick={finish}>Skip tour</button>}
          </div>
          <h2 id="ts-tour-title">{current.title}</h2>
          <div className="tsob-tourBody">{current.body}</div>
          {dots}
          <div className="tsob-tourFoot">
            {step > 0 && (
              <button type="button" className="tsob-btn" onClick={() => setStep(step - 1)}>Back</button>
            )}
            <button
              type="button"
              className="tsob-btn tsob-btnPrimary"
              autoFocus
              onClick={() => (isLast ? finish() : setStep(step + 1))}
            >
              {nextLabel}
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}

export default DashboardTour;
