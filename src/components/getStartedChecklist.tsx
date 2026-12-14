// src/components/getStartedChecklist.tsx
//
// First-run "Get started" checklist, docked to the bottom-right of the
// dashboard. The first unfinished item is expanded with its how-to and
// actions; finished items collapse to a struck-through line. It folds into a
// small progress pill (Hide checklist), and once every item is done it says so
// and offers Dismiss.
//
// The component only renders: the caller owns which items are done, whether
// it's collapsed, and whether it's dismissed, so the real dashboard can back it
// with Supabase and the /dummy demo with local state.
import React from "react";
import "./onboarding.css";

export type ChecklistAction = {
  label: string;
  onClick?: () => void;
  href?: string;
  primary?: boolean;
};

export type ChecklistItem = {
  id: string;
  label: string;
  done: boolean;
  /** How-to shown while this is the current item. */
  detail?: React.ReactNode;
  actions?: ChecklistAction[];
};

export interface GetStartedChecklistProps {
  items: ChecklistItem[];
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  /** Shown once every item is done. */
  onDismiss: () => void;
  /** Hide everything (e.g. while the tour is running). */
  hidden?: boolean;
  /** Rough time left, shown under the title while unfinished. */
  timeLeft?: string;
}

const RING_R = 22;
const RING_C = 2 * Math.PI * RING_R;

function ProgressRing({ done, total, size = 52 }: { done: number; total: number; size?: number }) {
  const frac = total ? done / total : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" role="img" aria-label={`${done} of ${total} done`} style={{ flex: "none" }}>
      <circle cx="26" cy="26" r={RING_R} fill="none" stroke="var(--tsob-track)" strokeWidth="5" />
      <circle
        cx="26" cy="26" r={RING_R} fill="none" stroke="var(--tsob-accent-ring)" strokeWidth="5" strokeLinecap="round"
        strokeDasharray={`${frac * RING_C} ${RING_C}`} transform="rotate(-90 26 26)"
        style={{ transition: "stroke-dasharray .3s ease" }}
      />
      {size >= 40 && (
        <text x="26" y="31" textAnchor="middle" fill="currentColor" fontSize="13" fontWeight="700">
          {done}/{total}
        </text>
      )}
    </svg>
  );
}

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

function ActionButton({ a }: { a: ChecklistAction }) {
  const cls = `tsob-btn${a.primary ? " tsob-btnPrimary" : ""}`;
  if (a.href) {
    return <a className={cls} href={a.href} onClick={a.onClick}>{a.label}</a>;
  }
  return <button type="button" className={cls} onClick={a.onClick}>{a.label}</button>;
}

export function GetStartedChecklist({
  items, collapsed, onCollapsedChange, onDismiss, hidden, timeLeft,
}: GetStartedChecklistProps) {
  if (hidden) return null;

  const total = items.length;
  const doneCount = items.filter((i) => i.done).length;
  const complete = doneCount === total;
  const activeId = items.find((i) => !i.done)?.id;

  if (collapsed) {
    return (
      <div className="tsob-dock">
        <button
          type="button"
          className="tsob-pill"
          onClick={() => onCollapsedChange(false)}
          aria-label={`Open the get-started checklist, ${doneCount} of ${total} done`}
        >
          <ProgressRing done={doneCount} total={total} size={28} />
          {complete ? "You're set up" : `Get started · ${doneCount} of ${total}`}
        </button>
      </div>
    );
  }

  return (
    <div className="tsob-dock">
      <aside className="tsob-panel" aria-label="Get started checklist">
        <div className="tsob-panelHead">
          <ProgressRing done={doneCount} total={total} />
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div className="tsob-panelTitle">{complete ? "You're set up" : "Get set up"}</div>
            <div className="tsob-panelSub">
              {complete ? "Nice work, Coach" : total - doneCount === 1 ? "One step left" : timeLeft ?? `${total - doneCount} steps left`}
            </div>
          </div>
        </div>

        <ol className="tsob-list">
          {items.map((item, idx) => {
            const active = item.id === activeId;
            const state = item.done ? "isDone" : active ? "isActive" : "";
            return (
              <li key={item.id} className={`tsob-item ${state}`} aria-current={active ? "step" : undefined}>
                <div className="tsob-itemRow">
                  <span className="tsob-mark" aria-hidden="true">{item.done ? <Check /> : idx + 1}</span>
                  <span className="tsob-itemLabel">
                    {item.label}
                    {item.done && <span className="tsob-srOnly"> (done)</span>}
                  </span>
                </div>
                {active && item.detail && <div className="tsob-itemDetail">{item.detail}</div>}
                {active && item.actions && item.actions.length > 0 && (
                  <div className="tsob-itemActions">
                    {item.actions.map((a) => <ActionButton key={a.label} a={a} />)}
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {complete && (
          <p className="tsob-note">Replay the tour anytime from the Tour button above the dashboard.</p>
        )}

        <button
          type="button"
          className="tsob-btnText"
          style={{ alignSelf: "flex-start" }}
          onClick={() => (complete ? onDismiss() : onCollapsedChange(true))}
        >
          {complete ? "Dismiss checklist" : "Hide checklist"}
        </button>
      </aside>
    </div>
  );
}

export default GetStartedChecklist;
