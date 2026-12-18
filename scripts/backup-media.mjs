/**
 * Télécharge tout le bucket Storage « media » en local.
 * Lit SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY depuis .env.local.
 * N’affiche jamais les clés. Dossier de sortie : backups/media (gitignoré).
 *
 * Usage : node scripts/backup-media.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BUCKET = "media";
const PAGE = 100;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvLocal() {
  const file = path.join(root, ".env.local");
  const out = {};
  if (!existsSync(file)) throw new Error(".env.local manquant");
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) out[match[1]] = match[2].trim();
  }
  return out;
}

function isFolder(item) {
  return !item.id && !item.metadata;
}

async function listPage(supabase, prefix, offset) {
  const { data, error } = await supabase.storage.from(BUCKET).list(prefix, {
    limit: PAGE,
    offset,
    sortBy: { column: "name", order: "asc" },
  });
  if (error) throw error;
  return data || [];
}

async function listAll(supabase, prefix = "") {
  const files = [];
  let offset = 0;
  for (;;) {
    const page = await listPage(supabase, prefix, offset);
    for (const item of page) {
      if (!item?.name || item.name === ".emptyFolderPlaceholder") continue;
      const next = prefix ? `${prefix}/${item.name}` : item.name;
      if (isFolder(item)) files.push(...(await listAll(supabase, next)));
      else files.push(next);
    }
    if (page.length < PAGE) break;
    offset += PAGE;
  }
  return files;
}

async function downloadFile(supabase, objectPath, destRoot) {
  const { data, error } = await supabase.storage.from(BUCKET).download(objectPath);
  if (error) throw error;
  const dest = path.join(destRoot, objectPath);
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, Buffer.from(await data.arrayBuffer()));
  return dest;
}

const env = loadEnvLocal();
const url = env.SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY requis dans .env.local");

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const destRoot = path.join(root, "backups", "media", stamp);
mkdirSync(destRoot, { recursive: true });

const files = await listAll(supabase);
let ok = 0;
const failed = [];
for (const objectPath of files) {
  try {
    await downloadFile(supabase, objectPath, destRoot);
    ok += 1;
  } catch (error) {
    failed.push({ path: objectPath, error: error?.message || String(error) });
  }
}

const manifest = {
  bucket: BUCKET,
  savedAt: new Date().toISOString(),
  files: ok,
  failed: failed.length,
  paths: files,
};
writeFileSync(path.join(destRoot, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

console.log(`bucket=${BUCKET} fichiers=${files.length} enregistres=${ok} echecs=${failed.length}`);
console.log(`dossier=${path.relative(root, destRoot)}`);
if (failed.length) {
  for (const item of failed) console.error(`echec ${item.path}: ${item.error}`);
  process.exitCode = 1;
}
