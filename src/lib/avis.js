/** Envoi d'un avis vers api/avis (jamais de clé secrète côté navigateur). */
export async function submitAvis(payload) {
  const response = await fetch("/api/avis", {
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
