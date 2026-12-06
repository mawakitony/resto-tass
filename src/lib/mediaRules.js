export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const VIDEO_WARN_BYTES = 3 * 1024 * 1024;
export const IMAGE_LARGE = 1600;
export const IMAGE_SMALL = 600;
export const VIDEO_ADVICE = "Recommandé : boucle de 15 à 30 s, 720p, sans son. Une image de poster est obligatoire.";

export const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "video/mp4",
  "application/pdf",
];

export function checkVideoFile(file) {
  if (!file) return { ok: false, message: "Aucun fichier." };
  if (file.type !== "video/mp4") return { ok: false, message: "Seules les vidéos MP4 sont acceptées." };
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: "Vidéo refusée : plus de 10 Mo. Utilisez plutôt un lien YouTube ou Vimeo." };
  }
  if (file.size > VIDEO_WARN_BYTES) {
    return { ok: true, warning: "Vidéo lourde (plus de 3 Mo) : elle sera lente sur mobile. " + VIDEO_ADVICE };
  }
  return { ok: true, warning: "" };
}
