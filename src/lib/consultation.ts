export const consultationHours = [
  { days: "Sunday–Thursday", time: "1–5 PM", start: 13, end: 17 },
  { days: "Friday", time: "11 AM–3 PM", start: 11, end: 15 },
] as const;

export const clinicHours = { start: 8, end: 19 } as const;

const nepalClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kathmandu", weekday: "short", hour: "numeric", hourCycle: "h23",
});

export function isConsultationOpen(now: Date) {
  const parts = nepalClock.formatToParts(now);
  const day = parts.find(({ type }) => type === "weekday")?.value;
  const hour = Number(parts.find(({ type }) => type === "hour")?.value);
  if (day === "Sat") return false;
  const schedule = consultationHours[day === "Fri" ? 1 : 0];
  return hour >= schedule.start && hour < schedule.end;
}

export function isClinicOpen(now: Date) {
  const hour = Number(nepalClock.formatToParts(now).find(({ type }) => type === "hour")?.value);
  return hour >= clinicHours.start && hour < clinicHours.end;
}
