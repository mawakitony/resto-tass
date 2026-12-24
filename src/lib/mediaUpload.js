import imageCompression from "browser-image-compression";
import { supabase } from "./supabase";
import { ACCEPTED_TYPES, IMAGE_LARGE, IMAGE_SMALL, MAX_UPLOAD_BYTES, checkVideoFile } from "./mediaRules";

async function dimensions(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function toWebp(file, maxWidthOrHeight) {
  const blob = await imageCompression(file, {
    maxWidthOrHeight,
    fileType: "image/webp",
    initialQuality: 0.78,
    useWebWorker: true,
  });
  const type = blob.type || "image/webp";
  return new File([blob], "image.webp", { type });
}

async function put(path, file, contentType) {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("too-large");
  const body = new Uint8Array(await file.arrayBuffer());
  const { error } = await supabase.storage.from("media").upload(path, body, { contentType, upsert: true });
  if (error) throw error;
}

export async function uploadImagePair(file, folder = "images") {
  if (!supabase) throw new Error("config");
  const large = await toWebp(file, IMAGE_LARGE);
  const small = await toWebp(file, IMAGE_SMALL);
  const largeSize = await dimensions(large);
  const smallSize = await dimensions(small);
  const id = crypto.randomUUID();
  const largePath = `${folder}/${id}.webp`;
  const smallPath = `${folder}/${id}-${IMAGE_SMALL}.webp`;
  await put(largePath, large, "image/webp");
  await put(smallPath, small, "image/webp");
  return {
    path: largePath,
    sm_path: smallPath,
    width: largeSize.width,
    height: largeSize.height,
    sm_width: smallSize.width,
    sm_height: smallSize.height,
  };
}

export async function uploadVideo(file, folder = "videos", fixedPath = "") {
  if (!supabase) throw new Error("config");
  const check = checkVideoFile(file);
  if (!check.ok) throw new Error(check.message);
  const path = fixedPath || `${folder}/${crypto.randomUUID()}.mp4`;
  await put(path, file, "video/mp4");
  return { path, warning: check.warning };
}

export async function uploadFile(file, folder = "fichiers") {
  if (!supabase) throw new Error("config");
  if (!ACCEPTED_TYPES.includes(file.type)) throw new Error("type");
  const safe = file.name.replace(/[^\w.-]+/g, "-").toLowerCase();
  const path = `${folder}/${crypto.randomUUID()}-${safe}`;
  await put(path, file, file.type);
  return path;
}
