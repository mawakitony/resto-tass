import { supabase } from "./supabase";

function client() {
  if (!supabase) throw new Error("config");
  return supabase;
}

export async function listRows(table, { select = "*", order = "position.asc" } = {}) {
  const [column, direction] = String(order).split(".");
  const { data, error } = await client()
    .from(table)
    .select(select)
    .order(column, { ascending: direction !== "desc" });
  if (error) throw error;
  return data || [];
}

export async function getRow(table, id, select = "*") {
  const { data, error } = await client().from(table).select(select).eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function insertRow(table, row) {
  const { data, error } = await client().from(table).insert(row).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateRow(table, id, patch) {
  const { data, error } = await client().from(table).update(patch).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

export async function deleteRow(table, id) {
  const { error } = await client().from(table).delete().eq("id", id);
  if (error) throw error;
}

export async function countWhere(table, match) {
  let query = client().from(table).select("id", { count: "exact", head: true });
  for (const [key, value] of Object.entries(match || {})) query = query.eq(key, value);
  const { count, error } = await query;
  if (error) throw error;
  return count || 0;
}

export async function swapPositions(table, a, b) {
  await updateRow(table, a.id, { position: b.position });
  await updateRow(table, b.id, { position: a.position });
}

const DEMO_TABLES = [
  "event_media",
  "gallery_items",
  "menu_items",
  "menu_categories",
  "events",
  "promotions",
  "packages",
  "poles",
  "testimonials",
];

export async function countDemoContent() {
  let total = 0;
  for (const table of DEMO_TABLES) {
    const { count, error } = await client().from(table).select("id", { count: "exact", head: true }).like("slug", "demo-%");
    if (error) throw error;
    total += count || 0;
  }
  return total;
}

export async function purgeDemoContent() {
  for (const table of DEMO_TABLES) {
    const { data, error } = await client().from(table).select("id").like("slug", "demo-%");
    if (error) throw error;
    const ids = (data || []).map((row) => row.id);
    if (!ids.length) continue;
    const { error: delError } = await client().from(table).delete().in("id", ids);
    if (delError) throw delError;
  }
}

export function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
