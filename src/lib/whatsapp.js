export function phoneDigits(phone) {
  return String(phone || "").replace(/\D/g, "");
}

/** Lien wa.me depuis un numéro international (« +228 70 00 00 00 »), message prérempli facultatif. */
export function whatsappUrl(phone, message = "") {
  const digits = phoneDigits(phone);
  if (!digits) return "";
  const text = String(message || "").trim();
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telUrl(phone) {
  const raw = String(phone || "").trim();
  const digits = phoneDigits(raw);
  if (!digits) return "";
  return `tel:${raw.startsWith("+") ? "+" : ""}${digits}`;
}

/** « +22870546096 » → « +228 70 54 60 96 » (espaces insécables) ; autres formats inchangés. */
export function formatPhone(phone) {
  const digits = phoneDigits(phone);
  if (/^228\d{8}$/.test(digits)) {
    return `+228\u00a0${digits.slice(3).match(/\d{2}/g).join("\u00a0")}`;
  }
  return String(phone || "").trim();
}
