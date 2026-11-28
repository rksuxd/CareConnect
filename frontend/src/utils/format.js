// The API sends dates as plain strings ("2026-11-21", "2026-11-21 09:00:00", "09:00:00")
export function parseDate(value) {
  if (!value) return null;
  const text = String(value);
  return new Date(text.length === 10 ? `${text}T00:00:00` : text.replace(" ", "T"));
}

export function formatDate(value) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
}

export function formatLongDate(value) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) : "";
}

export function formatDateTime(value) {
  const date = parseDate(value);
  return date
    ? date.toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "";
}

export function formatTime(value) {
  if (!value) return "";
  const [hours, minutes] = String(value).split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function todayInputValue() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const BLOCKS = ["Morning", "Afternoon", "Evening"];
