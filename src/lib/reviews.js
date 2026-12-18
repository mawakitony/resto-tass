export const VISIT_CONTEXTS = [
  { value: "restaurant", label: "Restaurant" },
  { value: "bar", label: "Bar" },
  { value: "patisserie", label: "Pâtisserie" },
  { value: "fast-food", label: "Fast-food" },
  { value: "espace-de-fetes", label: "Espace de fêtes" },
  { value: "evenement", label: "Événement" },
];

export const SOURCE_TYPES = [
  { value: "site", label: "Site" },
  { value: "google", label: "Google" },
  { value: "sur-place", label: "Sur place" },
  { value: "autre", label: "Autre" },
];

export function contextLabel(value) {
  return VISIT_CONTEXTS.find((item) => item.value === value)?.label || "";
}

export function sourceLabel(value) {
  return SOURCE_TYPES.find((item) => item.value === value)?.label || "";
}

export function reviewMonth(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Lome" }).format(date);
}

export function reviewStats(items) {
  const ratings = (items || []).map((item) => Number(item.rating)).filter((rating) => rating >= 1 && rating <= 5);
  const count = (items || []).length;
  if (!count || !ratings.length) return { count, average: null, label: "" };
  const average = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
  const formatted = average.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const noun = count > 1 ? "avis" : "avis";
  return { count, average, label: `${formatted} / 5 · ${count} ${noun}` };
}

export function googleReviewsUrl(value) {
  const url = String(value || "").trim();
  return url.startsWith("https://") ? url : "";
}
