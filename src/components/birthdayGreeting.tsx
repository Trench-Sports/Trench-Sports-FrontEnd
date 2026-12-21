// src/components/birthdayGreeting.tsx
// In-app "Happy birthday" message for the signed-in account holder, shown on
// their birthday (from profiles.date_of_birth). Mounted once in AppLayout and
// MobileLayout. Dismissing hides it until next year (per browser/phone).
import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";

/** Is `dob` (yyyy-mm-dd) today's month/day? Feb 29 birthdays get Feb 28 in non-leap years. */
export function isBirthdayToday(dob: string | null | undefined, today: Date = new Date()): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dob || "").trim());
  if (!m) return false;
  let month = Number(m[2]);
  let day = Number(m[3]);
  const y = today.getFullYear();
  const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  if (month === 2 && day === 29 && !isLeap) day = 28;
  return today.getMonth() + 1 === month && today.getDate() === day;
}

const dismissKey = (userId: string) => `ts_bday_dismissed_${userId}`;

function readDismissedYear(userId: string): number | null {
  try {
    const v = localStorage.getItem(dismissKey(userId));
    return v ? Number(v) : null;
  } catch {
    return null;
  }
}

function writeDismissedYear(userId: string, year: number) {
  try {
    localStorage.setItem(dismissKey(userId), String(year));
  } catch {
    /* storage blocked — the message just shows again next load */
  }
}

export default function BirthdayGreeting() {
  const [greeting, setGreeting] = useState<{ userId: string; firstName: string } | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;

    async function check(userId: string | null) {
      if (!userId || !supabase) {
        if (alive) setGreeting(null);
        return;
      }
      if (readDismissedYear(userId) === new Date().getFullYear()) return;
      const { data } = await supabase
        .from("profiles")
        .select("first_name, date_of_birth")
        .eq("user_id", userId)
        .maybeSingle();
      if (!alive || !data || !isBirthdayToday(data.date_of_birth)) return;
      setGreeting({ userId, firstName: (data.first_name || "").trim() });
    }

    supabase.auth.getSession().then(({ data }) => check(data.session?.user?.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") check(session?.user?.id ?? null);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!greeting) return null;

  const dismiss = () => {
    writeDismissedYear(greeting.userId, new Date().getFullYear());
    setGreeting(null);
  };

  return (
    <div
      role="status"
      style={{
        position: "fixed",
        left: 16,
        right: 16,
        // Top, below the header — the mobile shells have a fixed bottom nav.
        top: "calc(84px + env(safe-area-inset-top, 0px))",
        margin: "0 auto",
        maxWidth: 420,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "14px 16px",
        borderRadius: 16,
        background: "var(--panel)",
        border: "1px solid var(--panel-border)",
        boxShadow: "0 12px 32px rgba(0,0,0,0.28)",
        color: "var(--text)",
      }}
    >
      <span aria-hidden="true" style={{ fontSize: 28, lineHeight: 1 }}>🎂</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>
          Happy birthday{greeting.firstName ? `, ${greeting.firstName}` : ""}!
        </div>
        <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>
          Wishing you a great year from everyone at Trench Sports.
        </div>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss birthday message"
        className="iconButton"
        style={{ width: 32, height: 32, flexShrink: 0 }}
      >
        ✕
      </button>
    </div>
  );
}
