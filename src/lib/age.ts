// src/lib/age.ts
// Account holders (coaches/admins) must be adults. They tick an 18+ checkbox
// at signup/onboarding (profiles.age_confirmed_at — see
// supabase/profiles_age_attestation.sql) and give a DOB, which is checked here
// and by the profiles_enforce_min_age trigger (profiles_min_age.sql) and used
// for the in-app birthday message.
//
// Athletes must be MIN_ATHLETE_AGE or older (privacy policy, Nov 2026: the
// Services are not for children under 13). Coaches confirm it when adding an
// athlete; a known DOB is checked here and by the athletes_block_under13
// trigger (supabase/athletes_block_under13.sql) — keep the thresholds in sync.

export const MIN_ACCOUNT_AGE = 18;

/** Whole years between a yyyy-mm-dd date of birth and today, or null if unparseable. */
export function ageFromDob(dob: string, today: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dob || "").trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const birth = new Date(y, mo - 1, d);
  // Reject rollovers like 2001-02-31.
  if (birth.getFullYear() !== y || birth.getMonth() !== mo - 1 || birth.getDate() !== d) return null;
  if (birth > today) return null;

  let age = today.getFullYear() - y;
  const hadBirthday =
    today.getMonth() > mo - 1 || (today.getMonth() === mo - 1 && today.getDate() >= d);
  if (!hadBirthday) age -= 1;
  return age;
}

export function isAdultDob(dob: string): boolean {
  const age = ageFromDob(dob);
  return age !== null && age >= MIN_ACCOUNT_AGE;
}

/** Latest date of birth that still qualifies, as yyyy-mm-dd — for <input type="date" max>. */
export function maxAdultDob(today: Date = new Date()): string {
  const d = new Date(today.getFullYear() - MIN_ACCOUNT_AGE, today.getMonth(), today.getDate());
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Athletes younger than this may not be added to Trench Sports. */
export const MIN_ATHLETE_AGE = 13;

/** True when a valid DOB says the athlete is under 13. Unknown/blank DOB → false. */
export function isUnder13(dob: string | null | undefined): boolean {
  const age = ageFromDob(dob ?? "");
  return age !== null && age < MIN_ATHLETE_AGE;
}

export const ATHLETE_AGE_CONFIRM_LABEL = `I confirm this athlete is ${MIN_ATHLETE_AGE} years of age or older.`;

export const UNDER13_BLOCKED_MESSAGE =
  `Trench Sports is not available for athletes under ${MIN_ATHLETE_AGE}.`;

/** An athlete stored under the old under-13 "Athlete N" scheme (before Nov 2026). */
export function isAnonymizedAthlete(a: { first_name?: string | null; last_name?: string | null; under_13?: boolean | null } | null | undefined): boolean {
  if (!a) return false;
  return !!a.under_13 || (a.first_name === "Athlete" && /^\d+$/.test(a.last_name ?? ""));
}

export const AGE_CONFIRM_LABEL = `I confirm I am ${MIN_ACCOUNT_AGE} years of age or older.`;

export const UNDERAGE_MESSAGE = `You must be at least ${MIN_ACCOUNT_AGE} years old to create a Trench Sports account.`;
