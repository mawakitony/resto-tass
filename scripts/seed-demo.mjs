/**
 * Seed de démonstration — relançable sans doublons (slugs demo-*).
 * Lit SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY depuis .env.local.
 * Images sous media/placeholder/, crédits dans docs/credits-demo.md.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvLocal() {
  const file = path.join(root, ".env.local");
  const out = {};
  if (!existsSync(file)) throw new Error(".env.local manquant");
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

const env = loadEnvLocal();
const url = env.SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY requis dans .env.local");

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const HOURS = {
  week: {
    mon: [{ open: "11:00", close: "23:00" }],
    tue: [{ open: "11:00", close: "23:00" }],
    wed: [{ open: "11:00", close: "23:00" }],
    thu: [{ open: "11:00", close: "23:00" }],
    fri: [{ open: "11:00", close: "02:00" }],
    sat: [{ open: "11:00", close: "02:00" }],
    sun: [{ open: "11:00", close: "23:00" }],
  },
  exceptions: [],
};

/** Photos Unsplash (licence Unsplash — usage commercial OK). */
const PHOTOS = [
  { id: "restaurant-1", url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1600&q=80", author: "Nick Karvounis", authorUrl: "https://unsplash.com/@nickkarvounis", page: "https://unsplash.com/photos/unsplash-nickkarvounis", alt: "Salle de restaurant éclairée, tables dressées", albums: ["ambiance", "restaurant"] },
  { id: "bar-1", url: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=1600&q=80", author: "Elevate", authorUrl: "https://unsplash.com/@elevatenation", page: "https://unsplash.com/photos/elevate-bar", alt: "Comptoir de bar avec bouteilles et lumière chaude", albums: ["ambiance", "bar"] },
  { id: "cocktail-1", url: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1600&q=80", author: "Kelsey Knight", authorUrl: "https://unsplash.com/@kelseyannk", page: "https://unsplash.com/photos/kelsey-cocktail", alt: "Cocktail servi dans un verre à pied", albums: ["bar"] },
  { id: "food-1", url: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1600&q=80", author: "Brooke Lark", authorUrl: "https://unsplash.com/@brookelark", page: "https://unsplash.com/photos/brooke-food", alt: "Assiette de plats colorés vue du dessus", albums: ["plats", "restaurant"] },
  { id: "food-2", url: "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=1600&q=80", author: "Anna Pelzer", authorUrl: "https://unsplash.com/@annapelzer", page: "https://unsplash.com/photos/anna-salad", alt: "Salade fraîche dans une assiette blanche", albums: ["plats"] },
  { id: "pastry-1", url: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1600&q=80", author: "Caitlyn May", authorUrl: "https://unsplash.com/@caitlynmay", page: "https://unsplash.com/photos/caitlyn-cake", alt: "Gâteau au chocolat sur présentoir", albums: ["patisserie"] },
  { id: "pastry-2", url: "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1600&q=80", author: "Rahul D", authorUrl: "https://unsplash.com/@rahul_", page: "https://unsplash.com/photos/rahul-pastries", alt: "Assortiment de pâtisseries dans une vitrine", albums: ["patisserie"] },
  { id: "burger-demo", url: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=1600&q=80", author: "amirali mirhashemian", authorUrl: "https://unsplash.com/@amirealmir", page: "https://images.unsplash.com/photo-1550547660-d9450f859349", alt: "Burger et frites sur plateau", albums: ["plats"] },
  { id: "pizza-1", url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1600&q=80", author: "Ivan Torres", authorUrl: "https://unsplash.com/@iavnt", page: "https://unsplash.com/photos/ivan-pizza", alt: "Pizza margherita fraîchement sortie du four", albums: ["plats"] },
  { id: "party-1", url: "https://images.unsplash.com/photo-1519677100203-a0e668c92439?w=1600&q=80", author: "Austin Neill", authorUrl: "https://unsplash.com/@arstyy", page: "https://unsplash.com/photos/austin-party", alt: "Piste de danse en soirée, lumières colorées", albums: ["soirees"] },
  { id: "party-2", url: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1600&q=80", author: "Pablo Heimplatz", authorUrl: "https://unsplash.com/@pabloheimplatz", page: "https://unsplash.com/photos/pablo-event", alt: "Scène de concert avec public", albums: ["soirees", "espace-de-fetes"] },
  { id: "venue-1", url: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1600&q=80", author: "Allef Vinicius", authorUrl: "https://unsplash.com/@agforleep", page: "https://unsplash.com/photos/allef-venue", alt: "Salle de réception décorée pour un mariage", albums: ["espace-de-fetes"] },
  { id: "venue-2", url: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=1600&q=80", author: "Adi Goldstein", authorUrl: "https://unsplash.com/@adigold1", page: "https://unsplash.com/photos/adi-tables", alt: "Tables longues dressées dans une salle de fête", albums: ["espace-de-fetes"] },
  { id: "hero-1", url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1600&q=80", author: "Jay Wennington", authorUrl: "https://unsplash.com/@jaywennington", page: "https://unsplash.com/photos/jay-restaurant", alt: "Intérieur de restaurant moderne, ambiance soir", albums: ["ambiance"] },
  { id: "grill-1", url: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1600&q=80", author: "Chad Montano", authorUrl: "https://unsplash.com/@briewilly", page: "https://unsplash.com/photos/chad-grill", alt: "Viande grillée et légumes sur planche", albums: ["plats"] },
  { id: "dessert-1", url: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=1600&q=80", author: "Alex Lvrs", authorUrl: "https://unsplash.com/@alexlvrs", page: "https://unsplash.com/photos/alex-dessert", alt: "Dessert fruité en verrine", albums: ["patisserie"] },
];

const cacheDir = path.join(root, "tools-local/demo-images");
mkdirSync(cacheDir, { recursive: true });

async function downloadPhoto(photo) {
  const cache = path.join(cacheDir, `${photo.id}.jpg`);
  if (!existsSync(cache)) {
    const res = await fetch(photo.url, { headers: { "User-Agent": "resto-tass-seed/1.0" } });
    if (!res.ok) throw new Error(`download ${photo.id}: ${res.status}`);
    writeFileSync(cache, Buffer.from(await res.arrayBuffer()));
  }
  return readFileSync(cache);
}

async function uploadImagePair(photo) {
  const largePath = `placeholder/${photo.id}.webp`;
  const smallPath = `placeholder/${photo.id}-600.webp`;
  const { data: existing } = await supabase.storage.from("media").list("placeholder", { search: photo.id });
  const names = new Set((existing || []).map((f) => f.name));
  if (!names.has(`${photo.id}.webp`)) {
    let buffer;
    try {
      buffer = await downloadPhoto(photo);
    } catch (error) {
      console.warn(`  ↓ ${photo.id} indisponible (${error.message}), dégradé de secours`);
      buffer = await sharp({
        create: { width: 1600, height: 1000, channels: 3, background: { r: 0x0d, g: 0x72, b: 0x51 } },
      })
        .composite([
          {
            input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000">
              <rect width="1600" height="1000" fill="#0D7251"/>
              <text x="800" y="480" text-anchor="middle" font-family="Georgia, serif" font-size="48" fill="#F6F3EE">Photo à venir</text>
              <text x="800" y="540" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="28" fill="#F6F3EE" fill-opacity="0.8">${photo.alt}</text>
            </svg>`),
          },
        ])
        .jpeg()
        .toBuffer();
    }
    const large = await sharp(buffer).rotate().resize({ width: 1600, height: 1600, fit: "inside" }).webp({ quality: 78 }).toBuffer();
    const small = await sharp(buffer).rotate().resize({ width: 600, height: 600, fit: "inside" }).webp({ quality: 75 }).toBuffer();
    const largeMeta = await sharp(large).metadata();
    const smallMeta = await sharp(small).metadata();
    const up1 = await supabase.storage.from("media").upload(largePath, large, { contentType: "image/webp", upsert: true });
    if (up1.error) throw up1.error;
    const up2 = await supabase.storage.from("media").upload(smallPath, small, { contentType: "image/webp", upsert: true });
    if (up2.error) throw up2.error;
    return {
      path: largePath,
      sm_path: smallPath,
      width: largeMeta.width,
      height: largeMeta.height,
      sm_width: smallMeta.width,
      sm_height: smallMeta.height,
      alt: photo.alt,
    };
  }
  const largeMeta = { width: 1600, height: 1000 };
  try {
    const pub = supabase.storage.from("media").getPublicUrl(largePath).data.publicUrl;
    const head = await fetch(pub);
    if (head.ok) {
      const meta = await sharp(Buffer.from(await head.arrayBuffer())).metadata();
      largeMeta.width = meta.width;
      largeMeta.height = meta.height;
    }
  } catch {
    /* ignore */
  }
  return {
    path: largePath,
    sm_path: smallPath,
    width: largeMeta.width,
    height: largeMeta.height,
    sm_width: 600,
    sm_height: Math.round((600 * largeMeta.height) / largeMeta.width),
    alt: photo.alt,
  };
}

/** Update-or-insert by slug. Avoids PostgREST upsert + fill_slug creating demo-*-2 clones. */
async function upsertBySlug(table, rows) {
  const out = [];
  for (const row of rows) {
    const { data: existing, error: findError } = await supabase
      .from(table)
      .select("id")
      .eq("slug", row.slug)
      .maybeSingle();
    if (findError) throw findError;
    if (existing?.id) {
      const { data, error } = await supabase.from(table).update(row).eq("id", existing.id).select("*").single();
      if (error) throw error;
      out.push(data);
    } else {
      const { data, error } = await supabase.from(table).insert(row).select("*").single();
      if (error) throw error;
      out.push(data);
    }
  }
  return out;
}

/** Supprime tout le contenu demo-* (ordre FK-safe) avant réinsertion. */
async function purgeDemoContent() {
  const tables = [
    "event_media",
    "gallery_items",
    "menu_items",
    "menu_categories",
    "events",
    "promotions",
    "packages",
    "poles",
  ];
  for (const table of tables) {
    const { data, error } = await supabase.from(table).select("id").like("slug", "demo-%");
    if (error) throw error;
    const ids = (data || []).map((row) => row.id);
    if (!ids.length) continue;
    const { error: delError } = await supabase.from(table).delete().in("id", ids);
    if (delError) throw delError;
    console.log(`  purge ${table}: ${ids.length}`);
  }
}

async function main() {
  console.log("Seed démo…");
  await purgeDemoContent();
  const images = {};
  for (const photo of PHOTOS) {
    process.stdout.write(`  image ${photo.id}… `);
    images[photo.id] = await uploadImagePair(photo);
    console.log("ok");
  }

  const markBuf = readFileSync(path.join(root, "public/mark-bar-resto@2x.png"));
  await supabase.storage.from("media").upload("placeholder/logo-mark.png", markBuf, {
    contentType: "image/png",
    upsert: true,
  });

  const { error: settingsError } = await supabase
    .from("settings")
    .update({
      name: "Bar Resto",
      tagline: "Bar, restaurant et espace de fêtes à Lomé",
      short_description: "Bar Resto réunit bar, restaurant, pâtisserie, fast-food et espace événementiel sous un même toit à Lomé.",
      phone: "+22870546096",
      whatsapp: "+22870546096",
      email: "assikimawaki@gmail.com",
      address: "Lomé, Togo",
      neighborhood: "",
      maps_url: "https://maps.google.com/?q=Lome,+Togo",
      latitude: 6.1319,
      longitude: 1.2228,
      opening_hours: HOURS,
      price_range: "$$",
      hero_image: images["hero-1"],
      hero_video: {
        path: "hero/hero-720.mp4",
        poster: {
          path: "hero/hero-poster-1200.webp",
          sm_path: "hero/hero-poster-600.webp",
          width: 1200,
          height: 1500,
          sm_width: 600,
          sm_height: 750,
          alt: "Illustration du bar et du restaurant, un toast et un gâteau sous les guirlandes.",
        },
      },
      logo: {
        path: "placeholder/logo-mark.png",
        alt: "Bar Resto",
      },
    })
    .eq("slug", "etablissement");
  if (settingsError) throw settingsError;

  const poles = await upsertBySlug("poles", [
    { slug: "demo-bar", position: 1, kind: "bar", name: "Bar", tagline: "Cocktails et ambiance", description: "Espace bar pour l'apéritif et les soirées.", cover_image: images["bar-1"], event_types: [], whatsapp_message: "Bonjour, je souhaite des infos sur le bar." },
    { slug: "demo-restaurant", position: 2, kind: "restaurant", name: "Restaurant", tagline: "Cuisine du jour", description: "Plats maison, service à table.", cover_image: images["restaurant-1"], event_types: [], whatsapp_message: "Bonjour, je souhaite réserver une table." },
    { slug: "demo-patisserie", position: 3, kind: "patisserie", name: "Pâtisserie", tagline: "Douceurs du jour", description: "Gâteaux, viennoiseries et desserts.", cover_image: images["pastry-1"], event_types: [], whatsapp_message: "Bonjour, je souhaite commander en pâtisserie." },
    { slug: "demo-fast-food", position: 4, kind: "fast-food", name: "Fast-food", tagline: "Rapide et copieux", description: "Burgers, pizzas et menus à emporter.", cover_image: images["burger-demo"], event_types: [], whatsapp_message: "Bonjour, je souhaite commander au fast-food." },
    { slug: "demo-espace-de-fetes", position: 5, kind: "espace-de-fetes", name: "Espace de fêtes", tagline: "Privatisation et événements", description: "Salle pour anniversaires, mariages et soirées d'entreprise.", cover_image: images["venue-1"], capacity: 200, event_types: ["anniversaire", "mariage", "entreprise", "soirée"], whatsapp_message: "Bonjour, je souhaite un devis pour l'espace de fêtes." },
    { slug: "demo-terrain-de-basket", position: 6, kind: "autre", name: "Terrain de basket", tagline: "Jouer entre deux services", description: "Terrain de basket ouvert aux clients, à côté de l'espace de fêtes.", cover_image: images["venue-2"], event_types: [], whatsapp_message: "Bonjour, je souhaite des infos sur le terrain de basket." },
  ]);
  const poleBySlug = Object.fromEntries(poles.map((p) => [p.slug, p]));

  const categories = await upsertBySlug("menu_categories", [
    { slug: "demo-bar-cocktails", position: 1, pole_id: poleBySlug["demo-bar"].id, name: "Cocktails" },
    { slug: "demo-bar-softs", position: 2, pole_id: poleBySlug["demo-bar"].id, name: "Sans alcool" },
    { slug: "demo-resto-entrees", position: 1, pole_id: poleBySlug["demo-restaurant"].id, name: "Entrées" },
    { slug: "demo-resto-plats", position: 2, pole_id: poleBySlug["demo-restaurant"].id, name: "Plats" },
    { slug: "demo-resto-desserts", position: 3, pole_id: poleBySlug["demo-restaurant"].id, name: "Desserts" },
    { slug: "demo-patis-gateaux", position: 1, pole_id: poleBySlug["demo-patisserie"].id, name: "Gâteaux" },
    { slug: "demo-patis-viennoiseries", position: 2, pole_id: poleBySlug["demo-patisserie"].id, name: "Viennoiseries" },
    { slug: "demo-ff-burgers", position: 1, pole_id: poleBySlug["demo-fast-food"].id, name: "Burgers" },
    { slug: "demo-ff-pizzas", position: 2, pole_id: poleBySlug["demo-fast-food"].id, name: "Pizzas" },
    { slug: "demo-ff-menus", position: 3, pole_id: poleBySlug["demo-fast-food"].id, name: "Menus" },
  ]);
  const cat = Object.fromEntries(categories.map((c) => [c.slug, c]));

  const items = [
    { slug: "demo-cocktail-sunset", position: 1, category_id: cat["demo-bar-cocktails"].id, name: "Sunset Lomé", description: "Rhum, fruits locaux, citron vert.", prix_fcfa: 3500, image: images["cocktail-1"], tags: ["best-seller"], is_featured: true },
    { slug: "demo-cocktail-ginger", position: 2, category_id: cat["demo-bar-cocktails"].id, name: "Ginger Fire", description: "Gingembre, vodka, tonic.", prix_fcfa: 3000, tags: ["epice"] },
    { slug: "demo-soft-bissap", position: 1, category_id: cat["demo-bar-softs"].id, name: "Bissap maison", description: "Infusion de fleurs d'hibiscus.", prix_fcfa: 1500, tags: ["maison"] },
    { slug: "demo-soft-gingembre", position: 2, category_id: cat["demo-bar-softs"].id, name: "Jus de gingembre", description: "Frais, légèrement piquant.", prix_fcfa: 1500, tags: ["epice", "maison"] },
    { slug: "demo-entree-avocat", position: 1, category_id: cat["demo-resto-entrees"].id, name: "Avocat crevettes", description: "Avocat mûr, crevettes sautées.", prix_fcfa: 4500, image: images["food-2"], tags: ["nouveau"] },
    { slug: "demo-entree-salade", position: 2, category_id: cat["demo-resto-entrees"].id, name: "Salade du chef", description: "Légumes de saison, vinaigrette maison.", prix_fcfa: 3500, tags: ["vegetarien"] },
    { slug: "demo-plat-poisson", position: 1, category_id: cat["demo-resto-plats"].id, name: "Poisson braisé", description: "Accompagné d'attiéké ou de riz.", prix_fcfa: 6500, image: images["food-1"], tags: ["best-seller", "maison"], is_featured: true },
    { slug: "demo-plat-grillade", position: 2, category_id: cat["demo-resto-plats"].id, name: "Grillade mixte", description: "Viandes marinées, sauce maison.", prix_fcfa: 7500, image: images["grill-1"], tags: ["best-seller"] },
    { slug: "demo-plat-veggie", position: 3, category_id: cat["demo-resto-plats"].id, name: "Assiette végétarienne", description: "Légumes grillés, quinoa.", prix_fcfa: 5000, tags: ["vegetarien"] },
    { slug: "demo-dessert-verrine", position: 1, category_id: cat["demo-resto-desserts"].id, name: "Verrine fruits", description: "Crème et fruits frais.", prix_fcfa: 2500, image: images["dessert-1"] },
    { slug: "demo-gateau-choco", position: 1, category_id: cat["demo-patis-gateaux"].id, name: "Gâteau chocolat", description: "Part individuelle ou entier sur commande.", prix_fcfa: 2000, image: images["pastry-1"], tags: ["best-seller"], is_featured: true },
    { slug: "demo-gateau-fruit", position: 2, category_id: cat["demo-patis-gateaux"].id, name: "Tarte aux fruits", description: "Pâte sablée, crème, fruits de saison.", prix_fcfa: 2500 },
    { slug: "demo-croissant", position: 1, category_id: cat["demo-patis-viennoiseries"].id, name: "Croissant beurre", description: "Pur beurre, croustillant.", prix_fcfa: 1000, image: images["pastry-2"], tags: ["maison"] },
    { slug: "demo-pain-choco", position: 2, category_id: cat["demo-patis-viennoiseries"].id, name: "Pain au chocolat", description: "Deux barres de chocolat.", prix_fcfa: 1200 },
    { slug: "demo-burger-classic", position: 1, category_id: cat["demo-ff-burgers"].id, name: "Burger classique", description: "Bœuf, cheddar, sauce maison.", prix_fcfa: 4000, image: images["burger-demo"], tags: ["best-seller"], is_featured: true },
    { slug: "demo-burger-poulet", position: 2, category_id: cat["demo-ff-burgers"].id, name: "Burger poulet croustillant", description: "Filet pané, salade, mayo.", prix_fcfa: 3800 },
    { slug: "demo-pizza-margherita", position: 1, category_id: cat["demo-ff-pizzas"].id, name: "Pizza margherita", description: "Tomate, mozzarella, basilic.", prix_fcfa: 4500, image: images["pizza-1"], tags: ["vegetarien"] },
    { slug: "demo-pizza-royale", position: 2, category_id: cat["demo-ff-pizzas"].id, name: "Pizza royale", description: "Jambon, champignons, fromage.", prix_fcfa: 5500 },
    { slug: "demo-menu-midi", position: 1, category_id: cat["demo-ff-menus"].id, name: "Menu midi", description: "Burger ou pizza + boisson.", prix_fcfa: 5000, tags: ["nouveau"] },
    { slug: "demo-menu-famille", position: 2, category_id: cat["demo-ff-menus"].id, name: "Menu famille", description: "2 burgers, 1 pizza, 4 boissons.", prix_fcfa: 14000 },
  ].map((item) => ({
    tags: [],
    is_available: true,
    is_featured: false,
    ...item,
  }));
  await upsertBySlug("menu_items", items);

  /** Heure ronde en Africa/Lome (UTC+0 toute l'année). */
  function lomeAt(dayOffset, hour, minute = 0) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + dayOffset);
    date.setUTCHours(hour, minute, 0, 0);
    return date.toISOString();
  }
  const events = await upsertBySlug("events", [
    { slug: "demo-soiree-live", position: 1, title: "Soirée live", subtitle: "Musique et cocktails", starts_at: lomeAt(5, 21, 0), ends_at: lomeAt(6, 2, 0), venue_pole_id: poleBySlug["demo-bar"].id, venue_label: "Bar", poster: images["party-1"], cover_image: images["party-1"], description: "Une soirée avec DJ et cocktails signature.", prix_entree_fcfa: 2000 },
    { slug: "demo-brunch", position: 2, title: "Brunch du dimanche", subtitle: "Buffet et pâtisserie", starts_at: lomeAt(12, 11, 0), ends_at: lomeAt(12, 15, 0), venue_pole_id: poleBySlug["demo-restaurant"].id, venue_label: "Restaurant", poster: images["pastry-2"], cover_image: images["restaurant-1"], description: "Brunch libre, réservation conseillée.", prix_entree_fcfa: 8000 },
    { slug: "demo-nuit-retro", position: 3, title: "Nuit rétro", subtitle: "Ambiance années 90", starts_at: lomeAt(-20, 22, 30), ends_at: lomeAt(-19, 3, 30), venue_pole_id: poleBySlug["demo-espace-de-fetes"].id, venue_label: "Espace de fêtes", poster: images["party-2"], cover_image: images["party-2"], description: "Soirée passée — souvenirs en galerie." },
    { slug: "demo-lancement", position: 4, title: "Soirée d'ouverture", subtitle: "Merci d'être venus", starts_at: lomeAt(-40, 20, 0), ends_at: lomeAt(-39, 2, 0), venue_label: "Tout l'établissement", poster: images["venue-1"], cover_image: images["hero-1"], description: "Lancement de Bar Resto." },
  ]);
  const eventBySlug = Object.fromEntries(events.map((e) => [e.slug, e]));

  await upsertBySlug("event_media", [
    { slug: "demo-media-retro-1", position: 1, event_id: eventBySlug["demo-nuit-retro"].id, type: "image", image: images["party-2"], caption: "Piste de danse" },
    { slug: "demo-media-retro-2", position: 2, event_id: eventBySlug["demo-nuit-retro"].id, type: "image", image: images["party-1"], caption: "Ambiance" },
    { slug: "demo-media-ouv-1", position: 1, event_id: eventBySlug["demo-lancement"].id, type: "image", image: images["venue-2"], caption: "Salle dressée" },
    { slug: "demo-media-ouv-2", position: 2, event_id: eventBySlug["demo-lancement"].id, type: "image", image: images["hero-1"], caption: "Ouverture" },
  ]);

  await upsertBySlug("packages", [
    { slug: "demo-formule-intimiste", position: 1, name: "Formule intimiste", capacity_min: 20, capacity_max: 50, description: "Idéale pour un anniversaire ou une réunion.", includes: ["Salle privatisée", "Sono de base", "Décoration légère"], prix_a_partir_de_fcfa: 150000, images: [images["venue-2"]] },
    { slug: "demo-formule-reception", position: 2, name: "Formule réception", capacity_min: 80, capacity_max: 200, description: "Mariages et soirées d'entreprise.", includes: ["Salle complète", "Éclairage scène", "Coordination sur place", "Parking"], prix_a_partir_de_fcfa: null, images: [images["venue-1"], images["party-2"]] },
  ]);

  await upsertBySlug("promotions", [
    {
      slug: "demo-promo-happy",
      position: 1,
      title: "Happy hour",
      body: "Cocktails à -20 % de 17 h à 19 h (exemple de démonstration).",
      image: images["cocktail-1"],
      link_url: "/carte",
      starts_at: lomeAt(-1, 17, 0),
      ends_at: lomeAt(30, 19, 0),
      placements: ["bandeau", "accueil"],
    },
  ]);

  const galleryRows = [
    { slug: "demo-gal-1", position: 1, type: "image", image: images["hero-1"], album: "ambiance", caption: "Salle principale" },
    { slug: "demo-gal-2", position: 2, type: "image", image: images["bar-1"], album: "ambiance", caption: "Le bar", pole_id: poleBySlug["demo-bar"].id },
    { slug: "demo-gal-3", position: 3, type: "image", image: images["restaurant-1"], album: "ambiance", caption: "Restaurant", pole_id: poleBySlug["demo-restaurant"].id },
    { slug: "demo-gal-4", position: 4, type: "image", image: images["food-1"], album: "plats", caption: "Plat du jour" },
    { slug: "demo-gal-5", position: 5, type: "image", image: images["grill-1"], album: "plats", caption: "Grillades" },
    { slug: "demo-gal-6", position: 6, type: "image", image: images["burger-demo"], album: "plats", caption: "Burger" },
    { slug: "demo-gal-7", position: 7, type: "image", image: images["pizza-1"], album: "plats", caption: "Pizza" },
    { slug: "demo-gal-8", position: 8, type: "image", image: images["pastry-1"], album: "patisserie", caption: "Gâteau", pole_id: poleBySlug["demo-patisserie"].id },
    { slug: "demo-gal-9", position: 9, type: "image", image: images["pastry-2"], album: "patisserie", caption: "Vitrine" },
    { slug: "demo-gal-10", position: 10, type: "image", image: images["dessert-1"], album: "patisserie", caption: "Dessert" },
    { slug: "demo-gal-11", position: 11, type: "image", image: images["party-1"], album: "soirees", caption: "Soirée" },
    { slug: "demo-gal-12", position: 12, type: "image", image: images["party-2"], album: "soirees", caption: "Live" },
    { slug: "demo-gal-13", position: 13, type: "image", image: images["venue-1"], album: "espace-de-fetes", caption: "Réception", pole_id: poleBySlug["demo-espace-de-fetes"].id },
    { slug: "demo-gal-14", position: 14, type: "image", image: images["venue-2"], album: "espace-de-fetes", caption: "Tables" },
  ];
  await upsertBySlug("gallery_items", galleryRows);

  const credits = `# Crédits photos — contenu de démonstration

Toutes les images du seed sont sous [licence Unsplash](https://unsplash.com/license) (usage commercial autorisé, pas de permission nominative requise ; crédit apprécié).
Elles sont stockées dans le bucket \`media/placeholder/\` et liées à des slugs \`demo-*\`.

| Fichier | Auteur | Source |
| --- | --- | --- |
${PHOTOS.map((p) => `| \`placeholder/${p.id}.webp\` | [${p.author}](${p.authorUrl}) | [Unsplash](${p.url.split("?")[0]}) |`).join("\n")}

Les avis clients (\`testimonials\`) restent vides volontairement — aucun faux avis.
`;
  writeFileSync(path.join(root, "docs/credits-demo.md"), credits);
  console.log("Seed terminé. credits → docs/credits-demo.md");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
