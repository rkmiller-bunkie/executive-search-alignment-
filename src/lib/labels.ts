export const POSITION_LABELS = {
  superintendent_principal: "Superintendent/Principal",
  superintendent: "Superintendent",
  principal: "Site principal",
  other: "Other district leader",
} as const;

export const STATUS_LABELS = {
  setting_up: "Setting up",
  board_assessment: "Board assessment",
  candidate_assessment: "Candidate assessment",
  closed: "Closed",
} as const;

const fmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "America/Los_Angeles",
});

const fmtTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Los_Angeles",
});

/** Dates are shown in Pacific time. A bare YYYY-MM-DD is treated as a calendar date. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T12:00:00Z") : new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : fmt.format(d);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : fmtTime.format(d);
}
