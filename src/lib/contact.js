/** Envoi d'un message vers api/contact (jamais de clé secrète côté navigateur). */
export async function submitContact(payload) {
  const response = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  return {
    ok: response.ok && data.ok === true,
    status: response.status,
    error: data.error || null,
    fields: data.fields || [],
    message: data.message || "",
  };
}
