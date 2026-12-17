/**
 * Vérifie qu'une section vide ne laisse ni trou ni décalage (CLS) sur l'accueil.
 *
 * Par défaut : build de test (VITE_EMPTY_HOOK=1, active ?empty=… hors dev) dans .vite/test-dist,
 * servi par `vite preview`, puis Chrome (puppeteer-core) en réseau mobile lent.
 *   node scripts/test-empty-sections.mjs
 *   node scripts/test-empty-sections.mjs --url http://localhost:5173   (serveur dev déjà lancé)
 *   node scripts/test-empty-sections.mjs --fast                        (sans limitation réseau/CPU)
 * CHROME_PATH pour un autre Chrome.
 *
 * Vérification à la main : ouvrir /?empty=nextEvent,promo (instantané : jamais insérées)
 * ou /?empty=past,gallery&emptyMode=late (squelette puis retrait sous l'écran) ; aucun
 * .home-slot-spacer de hauteur > 0 ne doit rester.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { build, preview } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chrome = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const args = process.argv.slice(2);
const urlArg = args.includes("--url") ? args[args.indexOf("--url") + 1] : null;
const fast = args.includes("--fast");
const CLS_MAX = 0.01;
const SETTLE_MS = 3500;

const MOBILE = { name: "360", width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESKTOP = { name: "1280", width: 1280, height: 900, deviceScaleFactor: 1 };

const CASES = [
  { query: "", viewports: [MOBILE, DESKTOP] },
  { query: "empty=nextEvent,promo", absent: ["nextEvent", "promo"], viewports: [MOBILE, DESKTOP] },
  { query: "empty=nextEvent,promo,announce", absent: ["nextEvent", "promo"], noAnnounce: true, viewports: [MOBILE] },
  { query: "empty=nextEvent,promo,past,gallery&emptyMode=late", absent: ["nextEvent", "promo", "past", "gallery"], viewports: [MOBILE, DESKTOP] },
  {
    query: "empty=poles,nextEvent,featured,promo,past,gallery,announce",
    absent: ["poles", "nextEvent", "featured", "promo", "past", "gallery"],
    noAnnounce: true,
    viewports: [MOBILE, DESKTOP],
  },
];

async function startServer() {
  if (urlArg) return { base: urlArg.replace(/\/$/, ""), close: async () => {} };
  const outDir = path.join(root, ".vite/test-dist");
  process.env.VITE_EMPTY_HOOK = "1";
  await build({ root, logLevel: "warn", build: { outDir, emptyOutDir: true } });
  const server = await preview({ root, logLevel: "warn", build: { outDir }, preview: { port: 4179, strictPort: false } });
  const base = server.resolvedUrls.local[0].replace(/\/$/, "");
  return { base, close: () => new Promise((resolve) => server.httpServer.close(resolve)) };
}

async function measure(browser, url, viewport) {
  const page = await browser.newPage();
  const client = await page.createCDPSession();
  await client.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (!fast) {
    await page.emulateCPUThrottling(4);
    await client.send("Network.emulateNetworkConditions", {
      offline: false,
      downloadThroughput: Math.floor((1.6 * 1024 * 1024) / 8),
      uploadThroughput: Math.floor((750 * 1024) / 8),
      latency: 150,
    });
  }
  await page.setViewport(viewport);
  await page.evaluateOnNewDocument(() => {
    window.__shifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        const sources = (entry.sources || []).map((source) => {
          const node = source.node;
          if (!node || node.nodeType !== 1) return "(détaché)";
          const cls = typeof node.className === "string" ? node.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
          return `${node.tagName.toLowerCase()}${cls ? `.${cls}` : ""}`;
        });
        window.__shifts.push({ value: entry.value, t: Math.round(entry.startTime), sources });
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(url, { waitUntil: "networkidle2", timeout: 90000 });
  await page.evaluate(async (ms) => {
    if (document.fonts?.ready) await document.fonts.ready;
    await new Promise((resolve) => setTimeout(resolve, ms));
  }, SETTLE_MS);

  const result = await page.evaluate(() => {
    const rect = (el) => (el ? el.getBoundingClientRect().toJSON() : null);
    const spacers = [...document.querySelectorAll(".home-slot-spacer")]
      .map((el) => ({ slot: el.parentElement?.dataset.slot || "?", ...rect(el) }))
      .filter((box) => box.height > 0);
    const announceSlot = document.querySelector(".home-announce-slot");
    const pill = document.querySelector(".open-pill");
    const pillBox = rect(pill);
    let pillHit = false;
    if (pillBox && pillBox.width > 0) {
      const hit = document.elementFromPoint(pillBox.x + pillBox.width / 2, pillBox.y + pillBox.height / 2);
      pillHit = Boolean(hit && pill.contains(hit));
    }
    return {
      cls: window.__shifts.reduce((sum, shift) => sum + shift.value, 0),
      shifts: window.__shifts,
      spacers,
      slots: [...document.querySelectorAll(".home-slot")].map((el) => el.dataset.slot),
      announceSlot: announceSlot ? { filled: Boolean(announceSlot.querySelector(".announce")), height: rect(announceSlot).height } : null,
      banner: rect(document.querySelector(".demo-banner")),
      header: rect(document.querySelector(".site-header")),
      pill: pillBox,
      pillVisible: pill ? getComputedStyle(pill).visibility === "visible" : false,
      pillHit,
      innerHeight: window.innerHeight,
    };
  });
  await page.close();
  return result;
}

function check(testCase, viewport, result) {
  const failures = [];
  if (result.cls > CLS_MAX) failures.push(`CLS ${result.cls.toFixed(4)} > ${CLS_MAX}`);
  for (const spacer of result.spacers) failures.push(`trou visible : ${spacer.slot} (${Math.round(spacer.height)} px)`);
  for (const name of testCase.absent || []) if (result.slots.includes(name)) failures.push(`section « ${name} » encore présente`);
  if (testCase.noAnnounce && result.announceSlot) failures.push("emplacement d'annonce présent sans annonce");
  if (result.announceSlot && !result.announceSlot.filled) failures.push("emplacement d'annonce vide");
  if (result.banner) {
    if (result.header && result.header.top < result.banner.bottom - 0.5) failures.push("en-tête sous le bandeau démo");
    if (viewport.width <= 360 && result.banner.height > 36.5) failures.push(`bandeau démo ${result.banner.height} px à 360 px`);
  }
  if (result.header && result.header.bottom > result.innerHeight) failures.push("en-tête hors du premier écran");
  if (result.pillVisible && (!result.pillHit || result.pill.bottom > result.innerHeight)) failures.push("pastille d'ouverture masquée");
  return failures;
}

const server = await startServer();
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars"],
});

let failed = 0;
try {
  for (const testCase of CASES) {
    for (const viewport of testCase.viewports) {
      const url = `${server.base}/${testCase.query ? `?${testCase.query}` : ""}`;
      const result = await measure(browser, url, viewport);
      const failures = check(testCase, viewport, result);
      const label = `${viewport.name}px ${testCase.query || "(aucun forçage)"}`;
      const banner = result.banner ? ` bandeau=${Math.round(result.banner.height)}px` : "";
      const pill = result.pillVisible ? (result.pillHit ? " pastille=ok" : " pastille=masquée") : " pastille=en attente";
      console.log(`${failures.length ? "ÉCHEC" : "ok   "} ${label}  CLS=${result.cls.toFixed(4)} sections=[${result.slots.join(",")}]${banner}${pill}`);
      for (const failure of failures) console.log(`        - ${failure}`);
      if (failures.length) {
        failed += 1;
        for (const shift of result.shifts) console.log(`        t=${shift.t}ms ${shift.value.toFixed(4)} ${shift.sources.join(" + ")}`);
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}

console.log(failed ? `\n${failed} cas en échec` : "\nTous les cas passent");
process.exit(failed ? 1 : 0);
