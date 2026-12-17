/**
 * Collecte les layout-shifts (PerformanceObserver) sur 3 passages cache vide.
 * Usage: node scripts/cls-diagnose.mjs <url>
 */
import puppeteer from "puppeteer-core";
import { writeFileSync, mkdirSync } from "node:fs";

const chrome = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const url = process.argv[2];
if (!url) {
  console.error("Usage: node scripts/cls-diagnose.mjs <url>");
  process.exit(1);
}

mkdirSync("tools-local/lighthouse", { recursive: true });

function selectorFromNode(node) {
  if (!node) return "(unknown)";
  const parts = [];
  let el = node;
  for (let i = 0; i < 5 && el && el.nodeType === 1; i += 1) {
    let part = el.tagName?.toLowerCase() || "node";
    if (el.id) {
      part += `#${el.id}`;
      parts.unshift(part);
      break;
    }
    const cls = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2) : [];
    if (cls.length) part += `.${cls.join(".")}`;
    parts.unshift(part);
    el = el.parentElement;
  }
  return parts.join(" > ") || "(unknown)";
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--hide-scrollbars"],
});

const runs = [];

for (let run = 1; run <= 3; run += 1) {
  const page = await browser.newPage();
  const client = await page.createCDPSession();
  await client.send("Network.clearBrowserCache");
  await client.send("Network.setCacheDisabled", { cacheDisabled: true });
  await page.emulateCPUThrottling(4);
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  // Throttle via CDP (API puppeteer.emulateNetworkConditions casse sur Chrome récent)
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    downloadThroughput: Math.floor((1.6 * 1024 * 1024) / 8),
    uploadThroughput: Math.floor((750 * 1024) / 8),
    latency: 150,
    connectionType: "cellular3g",
  });

  await page.evaluateOnNewDocument(() => {
    window.__clsLog = [];
    const po = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          const sources = (entry.sources || []).map((s) => {
            const node = s.node;
            let sel = "(detached)";
            if (node && node.nodeType === 1) {
              const parts = [];
              let el = node;
              for (let i = 0; i < 6 && el && el.nodeType === 1; i += 1) {
                let part = el.tagName.toLowerCase();
                if (el.id) {
                  part += `#${el.id}`;
                  parts.unshift(part);
                  break;
                }
                const cls = (el.className && typeof el.className === "string" ? el.className : "")
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 3);
                if (cls.length) part += `.${cls.join(".")}`;
                parts.unshift(part);
                el = el.parentElement;
              }
              sel = parts.join(" > ");
            }
            return {
              selector: sel,
              previousRect: s.previousRect
                ? { x: s.previousRect.x, y: s.previousRect.y, w: s.previousRect.width, h: s.previousRect.height }
                : null,
              currentRect: s.currentRect
                ? { x: s.currentRect.x, y: s.currentRect.y, w: s.currentRect.width, h: s.currentRect.height }
                : null,
            };
          });
          window.__clsLog.push({
            value: entry.value,
            startTime: entry.startTime,
            sources,
          });
        }
      }
    });
    po.observe({ type: "layout-shift", buffered: true });
    window.__clsPo = po;
  });

  await page.goto(url, { waitUntil: "networkidle2", timeout: 90000 });
  await page.waitForSelector("h1", { timeout: 30000 }).catch(() => null);
  // Attend polices + contenu async
  await page.evaluate(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    await new Promise((r) => setTimeout(r, 3500));
  });

  const log = await page.evaluate(() => {
    window.__clsPo?.disconnect?.();
    const total = (window.__clsLog || []).reduce((sum, e) => sum + e.value, 0);
    return { total, shifts: window.__clsLog || [] };
  });

  runs.push({ run, total: log.total, shifts: log.shifts });
  console.log(`\n=== RUN ${run} — CLS total ${log.total.toFixed(4)} — ${log.shifts.length} shifts ===`);
  for (const shift of log.shifts) {
    const src = shift.sources?.[0]?.selector || "(no source)";
    console.log(`  t=${shift.startTime.toFixed(0)}ms  value=${shift.value.toFixed(4)}  ${src}`);
    for (const s of shift.sources || []) {
      if (s !== shift.sources[0]) console.log(`           + ${s.selector}`);
    }
  }
  await page.close();
}

const contrib = new Map();
for (const run of runs) {
  for (const shift of run.shifts) {
    for (const src of shift.sources?.length ? shift.sources : [{ selector: "(no source)" }]) {
      const key = src.selector;
      const prev = contrib.get(key) || { selector: key, sum: 0, count: 0, max: 0, times: [] };
      prev.sum += shift.value / (shift.sources?.length || 1);
      prev.count += 1;
      prev.max = Math.max(prev.max, shift.value);
      prev.times.push({ run: run.run, t: Math.round(shift.startTime), value: shift.value });
      contrib.set(key, prev);
    }
  }
}

const top = [...contrib.values()].sort((a, b) => b.sum - a.sum).slice(0, 10);
console.log("\n=== TOP CONTRIBUTEURS (somme sur 3 runs) ===");
for (const [i, item] of top.entries()) {
  console.log(`${i + 1}. sum=${item.sum.toFixed(4)} max=${item.max.toFixed(4)} n=${item.count}`);
  console.log(`   ${item.selector}`);
}

writeFileSync(
  "tools-local/lighthouse/cls-diagnose.json",
  JSON.stringify({ url, runs, top }, null, 2)
);
console.log("\nWrote tools-local/lighthouse/cls-diagnose.json");
await browser.close();
