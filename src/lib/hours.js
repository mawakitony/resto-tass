import { site } from "../config/site.js";
import fr from "../i18n/fr-shell.js";

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const WEEK_DAYS_FR = { ...fr.hours.days };

const WEEKDAY_INDEX = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const DAY = 1440;
const formatters = new Map();

function frT(path, params = {}) {
  const value = path.split(".").reduce((node, key) => node?.[key], fr);
  return String(value ?? path).replace(/\{(\w+)\}/g, (_, key) => params[key] ?? "");
}

function toMinutes(value) {
  const match = TIME.exec(String(value ?? "").trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** Plage en minutes ; une fermeture ≤ ouverture se termine le lendemain (close > 1440). */
function cleanRanges(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((range) => {
      const open = toMinutes(range?.open);
      let close = toMinutes(range?.close);
      if (open == null || close == null) return null;
      if (close <= open) close += DAY;
      return { open, close };
    })
    .filter(Boolean)
    .sort((a, b) => a.open - b.open);
}

export function parseHours(raw) {
  const week = {};
  for (const key of DAY_KEYS) week[key] = cleanRanges(raw?.week?.[key]);
  const exceptions = (Array.isArray(raw?.exceptions) ? raw.exceptions : [])
    .filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item?.date || ""))
    .map((item) => ({
      date: item.date,
      closed: Boolean(item.closed),
      ranges: cleanRanges(item.ranges),
      label: item.label || "",
    }));
  return { week, exceptions };
}

export function hasHours(hours) {
  return Boolean(hours) && DAY_KEYS.some((key) => hours.week[key]?.length);
}

function formatter(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        weekday: "short",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      })
    );
  }
  return formatters.get(timeZone);
}

/** Date, jour et minute courants dans le fuseau du site (Africa/Lome). */
export function zonedNow(date = Date.now(), timeZone = site.timezone) {
  const parts = Object.fromEntries(
    formatter(timeZone)
      .formatToParts(new Date(date))
      .map((part) => [part.type, part.value])
  );
  const dayIndex = WEEKDAY_INDEX[parts.weekday] ?? 0;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    dayIndex,
    dayKey: DAY_KEYS[dayIndex],
    minutes: (Number(parts.hour) % 24) * 60 + Number(parts.minute),
  };
}

function shiftDate(dateKey, offset) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10);
}

function exceptionOn(hours, dateKey) {
  return hours.exceptions.find((item) => item.date === dateKey) || null;
}

function rangesOn(hours, dateKey, dayIndex) {
  const exception = exceptionOn(hours, dateKey);
  if (exception) return exception.closed ? [] : exception.ranges;
  return hours.week[DAY_KEYS[dayIndex]] || [];
}

export function todayRanges(hours, date = Date.now()) {
  if (!hours) return [];
  const now = zonedNow(date);
  return rangesOn(hours, now.date, now.dayIndex);
}

/**
 * { open: true, closesAt } ou { open: false, opensAt, opensIn (jours), opensDay }.
 * null si aucun horaire n'est saisi (la pastille est alors masquée).
 */
export function openStatus(hours, date = Date.now()) {
  if (!hasHours(hours) && !hours?.exceptions?.length) return null;
  const now = zonedNow(date);
  const today = rangesOn(hours, now.date, now.dayIndex);
  const yesterday = rangesOn(hours, shiftDate(now.date, -1), (now.dayIndex + 6) % 7);
  const current =
    today.find((range) => range.open <= now.minutes && now.minutes < range.close) ||
    yesterday.find((range) => range.close > DAY && now.minutes < range.close - DAY);
  if (current) return { open: true, closesAt: current.close % DAY };
  for (let offset = 0; offset < 8; offset += 1) {
    const dayIndex = (now.dayIndex + offset) % 7;
    const ranges = offset === 0 ? today : rangesOn(hours, shiftDate(now.date, offset), dayIndex);
    const next = ranges.find((range) => offset > 0 || range.open > now.minutes);
    if (next) return { open: false, opensAt: next.open, opensIn: offset, opensDay: DAY_KEYS[dayIndex] };
  }
  return { open: false, opensAt: null, opensIn: null, opensDay: null };
}

/** 660 → « 11 h », 690 → « 11 h 30 ». */
export function formatClock(minutes) {
  const value = ((minutes % DAY) + DAY) % DAY;
  const hour = Math.floor(value / 60);
  const minute = value % 60;
  return minute ? `${hour}\u00a0h\u00a0${String(minute).padStart(2, "0")}` : `${hour}\u00a0h`;
}

export function openLabelParts(status, t = frT) {
  if (!status) return null;
  if (status.open) return { main: t("hours.open"), detail: "" };
  if (status.opensAt == null) return { main: t("hours.closed"), detail: "" };
  const time = formatClock(status.opensAt);
  let detail;
  if (status.opensIn === 0) detail = t("hours.opensToday", { time });
  else if (status.opensIn === 1) detail = t("hours.opensTomorrow", { time });
  else detail = t("hours.opensOn", { day: t(`hours.daysInline.${status.opensDay}`), time });
  return { main: t("hours.closed"), detail };
}

/** « Ouvert » ou « Fermé · ouvre à 11 h ». */
export function formatOpenLabel(status, t = frT) {
  const parts = openLabelParts(status, t);
  if (!parts) return "";
  return parts.detail ? `${parts.main} · ${parts.detail}` : parts.main;
}

export function formatRanges(ranges, t = frT) {
  if (!ranges?.length) return t("hours.closedDay");
  return ranges.map((range) => `${formatClock(range.open)} – ${formatClock(range.close)}`).join(", ");
}

/** Semaine du lundi au dimanche ; la ligne du jour tient compte d'une fermeture exceptionnelle. */
export function weekSchedule(hours, date = Date.now(), t = frT) {
  if (!hours) return [];
  const now = zonedNow(date);
  const exception = exceptionOn(hours, now.date);
  return DAY_KEYS.map((key, index) => {
    const isToday = index === now.dayIndex;
    const ranges = isToday ? rangesOn(hours, now.date, index) : hours.week[key];
    return {
      key,
      label: t(`hours.days.${key}`),
      ranges,
      text: formatRanges(ranges, t),
      isToday,
      note: isToday && exception ? exception.label : "",
    };
  });
}

/** Jours consécutifs aux horaires identiques regroupés : « Lun – Jeu », « 11 h – 23 h ». */
export function hoursSummary(hours, t = frT) {
  if (!hasHours(hours)) return [];
  const groups = [];
  DAY_KEYS.forEach((key) => {
    const text = formatRanges(hours.week[key], t);
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.to = key;
    else groups.push({ from: key, to: key, text });
  });
  return groups.map((group) => ({
    key: group.from,
    label:
      group.from === group.to
        ? t(`hours.daysShort.${group.from}`)
        : `${t(`hours.daysShort.${group.from}`)} – ${t(`hours.daysShort.${group.to}`)}`,
    text: group.text,
  }));
}

const localeTags = { fr: "fr-FR", en: "en-GB" };

/** « samedi 21 décembre » dans le fuseau du site. */
export function formatDay(iso, locale = "fr", { weekday = "long", year } = {}) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(localeTags[locale] || locale, {
    timeZone: site.timezone,
    weekday: weekday || undefined,
    day: "numeric",
    month: "long",
    year,
  }).format(new Date(iso));
}

/** « 23 h 30 » dans le fuseau du site. */
export function formatTimeOf(iso) {
  if (!iso) return "";
  return formatClock(zonedNow(Date.parse(iso)).minutes);
}
