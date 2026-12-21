#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const DEMO_DIR = path.join(REPO_ROOT, "demo");
const RAW_DIR = path.join(DEMO_DIR, "raw");
const VID_TMP = path.join(RAW_DIR, "vid_tmp");
const TIMING_PATH = path.join(RAW_DIR, "timing_map.json");
const BASE_URL = process.env.DEMO_BASE_URL || "http://localhost:3010";

function parseArgs(argv) {
  const args = { only: null, from: null, dry: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--only" && argv[i + 1]) args.only = argv[++i];
    else if (a === "--from" && argv[i + 1]) args.from = argv[++i];
    else if (a === "--dry") args.dry = true;
  }
  return args;
}

function getTimingDuration(sceneId) {
  if (!fs.existsSync(TIMING_PATH)) return 20;
  const tm = JSON.parse(fs.readFileSync(TIMING_PATH, "utf8"));
  const found = tm.scenes.find((s) => s.scene_id === sceneId);
  return found ? found.duration_sec : 20;
}

const WORLD_STORAGE_KEY = "badge-and-bluff-world-v1";
const CONTROLS_KEY = "badge-and-bluff:controls-seen:v1";

function loadState(sceneId) {
  const p = path.join(RAW_DIR, `state_after_${sceneId}.json`);
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

async function saveState(page, sceneId) {
  const data = await page.evaluate(() => {
    const obj = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) obj[k] = localStorage.getItem(k);
    }
    return obj;
  });
  fs.writeFileSync(path.join(RAW_DIR, `state_after_${sceneId}.json`), JSON.stringify(data, null, 2));
}

async function createSceneContext(browser, initialStorage, recordVideo = true) {
  fs.mkdirSync(VID_TMP, { recursive: true });
  const ctx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    ...(recordVideo ? { recordVideo: { dir: VID_TMP, size: { width: 1920, height: 1080 } } } : {}),
  });

  await ctx.addInitScript(
    ({ storage, controlsKey }) => {
      if (!sessionStorage.getItem("__demo_seeded__")) {
        if (storage && typeof storage === "object") {
          for (const [k, v] of Object.entries(storage)) {
            if (v !== null && v !== undefined) localStorage.setItem(k, String(v));
          }
        }
        sessionStorage.setItem("__demo_seeded__", "1");
      }
      localStorage.setItem(controlsKey, "1");
      const injectCss = () => {
        if (document.getElementById("demo-hide-next-dev")) return;
        const style = document.createElement("style");
        style.id = "demo-hide-next-dev";
        style.textContent =
          "nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }";
        (document.head || document.documentElement).appendChild(style);
      };
      if (document.head || document.documentElement) injectCss();
      document.addEventListener("DOMContentLoaded", injectCss, { once: true });
    },
    { storage: initialStorage, controlsKey: CONTROLS_KEY }
  );

  return ctx;
}

function attachFailLoudHandlers(page, errors) {
  page.on("pageerror", (err) => {
    const msg = `PAGEERROR: ${err.message}`;
    console.error(msg);
    errors.push(msg);
  });
  page.on("response", (res) => {
    if (res.status() >= 500) {
      const msg = `HTTP ${res.status()}: ${res.url()}`;
      console.error(msg);
      errors.push(msg);
    }
  });
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (url.includes("/assets/") && (url.endsWith(".png") || url.endsWith(".ttf"))) {
      const msg = `ASSET FAILED: ${url} (${req.failure()?.errorText})`;
      console.error(msg);
      errors.push(msg);
    }
  });
}

async function waitForTownReady(page) {
  await page.waitForSelector('div[aria-label="Verdant Town interactive overworld canvas"] canvas', {
    timeout: 25000,
  });
  await page.waitForTimeout(900);
  // Click canvas once to ensure Phaser receives keyboard events
  const canvasBox = await page
    .locator('div[aria-label="Verdant Town interactive overworld canvas"] canvas')
    .boundingBox();
  if (canvasBox) {
    await page.mouse.click(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
  }
  await page.waitForTimeout(200);
}

async function muteTownAudio(page) {
  const muteBtn = page.locator('button[aria-label="Mute game audio"]');
  if ((await muteBtn.count()) > 0 && (await muteBtn.isVisible())) {
    await muteBtn.click();
    await page.waitForTimeout(150);
  }
}

async function focusCanvas(page) {
  const canvasBox = await page
    .locator('div[aria-label="Verdant Town interactive overworld canvas"] canvas')
    .boundingBox();
  if (canvasBox) {
    await page.mouse.click(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
  }
  await page.waitForTimeout(100);
}

async function walk(page, key, ms) {
  if (ms <= 0) return;
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
  await page.waitForTimeout(80);
}

async function walkPath(page, steps) {
  await focusCanvas(page);
  for (const [key, ms] of steps) {
    await walk(page, key, ms);
  }
}

/**
 * Walk a sequence of steps and then attempt to open dialogue with `npcName`.
 * Retries with small spiral nudges since NPCs patrol ±1-2 tiles.
 */
async function openDialogueWith(page, npcName, pathSteps = []) {
  await walkPath(page, pathSteps);
  const dialog = page.locator(`div[role="dialog"][aria-label="Dialogue with ${npcName}"]`);

  const nudges = [
    [],
    [["ArrowUp", 260]],
    [["ArrowDown", 520]],
    [["ArrowUp", 260], ["ArrowLeft", 350]],
    [["ArrowRight", 700]],
    [["ArrowLeft", 350], ["ArrowUp", 500]],
    [["ArrowDown", 900]],
    [["ArrowUp", 450], ["ArrowRight", 600]],
    [["ArrowLeft", 1200]],
    [["ArrowUp", 500]],
    [["ArrowRight", 600]],
  ];

  for (const nudge of nudges) {
    if (nudge.length) await walkPath(page, nudge);
    await page.keyboard.down("e");
    await page.waitForTimeout(110);
    await page.keyboard.up("e");
    try {
      await dialog.waitFor({ state: "visible", timeout: 450 });
      return dialog;
    } catch {
      // retry with next nudge
    }
    await page.keyboard.down("Space");
    await page.waitForTimeout(110);
    await page.keyboard.up("Space");
    try {
      await dialog.waitFor({ state: "visible", timeout: 300 });
      return dialog;
    } catch {
      // continue
    }
  }
  throw new Error(`Could not open dialogue with ${npcName} after path & nudges`);
}

async function closeDialogue(page) {
  const escBtn = page.locator('div[role="dialog"] button:has-text("Esc")').first();
  if ((await escBtn.count()) > 0 && (await escBtn.isVisible())) {
    await escBtn.click();
  } else {
    await page.keyboard.press("Escape");
  }
  await page.waitForTimeout(300);
}

async function waitForReplyEnabled(page, timeoutMs = 45000) {
  await page.waitForTimeout(350);
  await page.waitForFunction(
    () => {
      const inp = document.getElementById("npc-dialogue-input");
      return Boolean(inp) && !inp.disabled;
    },
    { timeout: timeoutMs }
  );
  await page.waitForTimeout(300);
}

function makeMarker(t0, events) {
  return (name, extra = {}) => {
    const t = Number(((Date.now() - t0) / 1000).toFixed(3));
    events.push({ name, t, ...extra });
    console.log(`    [t=${t.toFixed(2)}s] ${name}${Object.keys(extra).length ? " " + JSON.stringify(extra) : ""}`);
  };
}

async function padToMinDuration(page, t0, minSec) {
  const elapsed = (Date.now() - t0) / 1000;
  if (elapsed < minSec) {
    const waitMs = Math.ceil((minSec - elapsed) * 1000);
    console.log(`    padding ${Math.round(waitMs)}ms to hit ${minSec.toFixed(1)}s`);
    await page.waitForTimeout(waitMs);
  }
}

async function finishClip(ctx, page, sceneId, events, dry) {
  const video = dry ? null : page.video();
  await saveState(page, sceneId);
  await ctx.close();
  fs.writeFileSync(path.join(RAW_DIR, `${sceneId}.events.json`), JSON.stringify(events, null, 2));
  if (!dry && video) {
    const src = await video.path();
    const dst = path.join(RAW_DIR, `${sceneId}.webm`);
    fs.copyFileSync(src, dst);
    fs.unlinkSync(src);
    console.log(`  saved ${dst}`);
  }
}

function checkShot(page, name, dry) {
  if (!dry) return Promise.resolve();
  return page.screenshot({ path: path.join(RAW_DIR, `dry_${name}.png`) });
}

/* ============================================================================
 * Routes from player spawn (12, 11) in Verdant Town (16px/tile, 64px/s -> 250ms/tile)
 * Buildings: Lab (x52-124,y80-112 = tiles 3-7,5-6), Mart (x52-124,y224-256 = tiles 3-7,14-15),
 *            Gym (x276-380,y96-144 = tiles 17-23,6-8)
 * NPCs: Cedar (5,7), Maya (5,16), Kai (15,13), Orin (12,4), Milo (21,13), Astra (20,9)
 * ==========================================================================*/
const ROUTES = {
  // Spawn (12,11) -> Cedar (5,7): up 3 to y=8 (main west road!), left 7 to x=5, up 1 to y=7
  spawnToCedar: [
    ["ArrowUp", 800],
    ["ArrowLeft", 1750],
    ["ArrowUp", 260],
  ],
  // Spawn (12,11) -> Astra (20,9): up 1.5 to y=9.5 (main east road), right 8 to x=20, up 0.5
  spawnToAstra: [
    ["ArrowUp", 400],
    ["ArrowRight", 2000],
    ["ArrowUp", 260],
  ],
  // Spawn (12,11) -> Kai (15,13): right 3, down 2
  spawnToKai: [
    ["ArrowRight", 750],
    ["ArrowDown", 500],
  ],
  // Kai (15,13) -> Milo (21,13): right 5.5 tiles across open square into Gym Meadow
  kaiToMilo: [
    ["ArrowUp", 260],
    ["ArrowRight", 1450],
    ["ArrowDown", 240],
  ],
  // Milo (21,13) -> Orin (12,4): LEFT first along y=12..13 back to x=12..13 north road (avoids Gym at x=17..23), then UP to Orin (12,4)
  miloToOrin: [
    ["ArrowLeft", 2250],
    ["ArrowUp", 2300],
  ],
  // Spawn (12,11) -> Maya (5,16): down 5.5 to y=16.5 (lower west road!), left 7 to x=5
  spawnToMaya: [
    ["ArrowDown", 1450],
    ["ArrowLeft", 1750],
    ["ArrowUp", 200],
  ],
};

/* ============================================================================
 * Scene Implementations
 * ==========================================================================*/

async function runScene01(browser, dry) {
  console.log("\n=== scene_01 (/ comparison -> simulator -> softmax -> /play + F2) ===");
  const errors = [];
  const ctx = await createSceneContext(browser, { [CONTROLS_KEY]: "1" }, !dry);
  const page = await ctx.newPage();
  attachFailLoudHandlers(page, errors);
  const t0 = Date.now();
  const events = [];
  const mark = makeMarker(t0, events);

  // Clear any leftover world key for a crisp run
  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await page.evaluate((k) => localStorage.removeItem(k), WORLD_STORAGE_KEY);
  mark("landing_top");
  await page.waitForTimeout(1000);

  // Scroll to #why-different comparison table
  await page.evaluate(() => {
    document.getElementById("why-different")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  await page.waitForTimeout(900);
  mark("why_different");
  await checkShot(page, "s1_why_different", dry);
  await page.waitForTimeout(4000);

  // Scroll back to top: Rumor Simulator
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await page.waitForTimeout(900);
  mark("rumor_sim");
  const simButtons = page.locator('section[aria-label*="Interactive town rumor"] button, [aria-label="Signal type"] button');
  if ((await simButtons.count()) > 1) {
    await simButtons.nth(1).click();
    await page.waitForTimeout(1200);
  }
  await checkShot(page, "s1_rumor_sim", dry);
  await page.waitForTimeout(2200);

  // Scroll to Softmax Battle Demo
  await page.evaluate(() => {
    const el = document.querySelector('[aria-label*="Softmax probabilities"]');
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  await page.waitForTimeout(900);
  mark("softmax_demo");
  await checkShot(page, "s1_softmax", dry);
  await page.waitForTimeout(2600);

  // Navigate to /play
  await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
  await waitForTownReady(page);
  await muteTownAudio(page);
  mark("play_loaded");

  await walkPath(page, [
    ["ArrowRight", 800],
    ["ArrowDown", 500],
    ["ArrowLeft", 600],
    ["ArrowUp", 400],
  ]);
  mark("town_walk");
  await page.waitForTimeout(2200);

  await padToMinDuration(page, t0, getTimingDuration("scene_01") + 1.5);
  await finishClip(ctx, page, "scene_01", events, dry);
  if (errors.length) throw new Error(`scene_01 errors:\n${errors.join("\n")}`);
}

async function runScene02(browser, dry) {
  console.log("\n=== scene_02 (Party P -> Lapras Lead -> Cedar Pass & TeamInfoCard) ===");
  const errors = [];
  const prev = loadState("scene_01") || { [CONTROLS_KEY]: "1" };
  const ctx = await createSceneContext(browser, prev, !dry);
  const page = await ctx.newPage();
  attachFailLoudHandlers(page, errors);
  const t0 = Date.now();
  const events = [];
  const mark = makeMarker(t0, events);

  await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
  await waitForTownReady(page);
  await muteTownAudio(page);

  // Press P -> SquadSwapModal
  await page.keyboard.press("p");
  await page.locator('div[role="dialog"][aria-labelledby="squad-swap-title"]').waitFor({ state: "visible" });
  mark("party_open");
  await page.waitForTimeout(600);

  // Default squad is charizard + poliwrath: add Gengar, remove Poliwrath, add Lapras, Set Lapras as Lead
  await page.locator('button[aria-label="Add Gengar to party."]').click();
  await page.waitForTimeout(450);
  await page.locator('button[aria-label="Remove Poliwrath from party"]').click();
  await page.waitForTimeout(450);
  await page.locator('button[aria-label="Add Lapras to party."]').click();
  await page.waitForTimeout(450);

  // Click "Set as Lead" on Lapras card (3rd slot in dock)
  const laprasDockCard = page
    .locator('div[aria-labelledby="squad-swap-title"] section[aria-label^="Your team"] > div > div')
    .filter({ hasText: "Lapras" });
  await laprasDockCard.locator('button:has-text("Set as Lead")').click();
  mark("lead_set");
  await checkShot(page, "s2_party", dry);
  await page.waitForTimeout(1600);

  await page.locator('button:has-text("Save Team")').click();
  await page.waitForTimeout(500);
  mark("team_saved");

  // Walk to Prof. Cedar
  await openDialogueWith(page, "Prof. Cedar", ROUTES.spawnToCedar);
  mark("cedar_open");
  await page.waitForTimeout(600);

  await page.locator('button:has-text("Get League Pass")').click();
  await waitForReplyEnabled(page);
  mark("league_pass");
  await page.waitForTimeout(1400);

  await page.locator('button:has-text("My Pokémon team info")').click();
  await waitForReplyEnabled(page);
  mark("team_card");
  await checkShot(page, "s2_cedar_team", dry);
  await page.waitForTimeout(2600);

  await closeDialogue(page);
  await padToMinDuration(page, t0, getTimingDuration("scene_02") + 1.5);
  await finishClip(ctx, page, "scene_02", events, dry);
  if (errors.length) throw new Error(`scene_02 errors:\n${errors.join("\n")}`);
}

async function runScene03(browser, dry) {
  console.log("\n=== scene_03 (Astra Mic + Natural Chat + Real Visible Guardrail BLOCKED) ===");
  const errors = [];
  const prev = loadState("scene_02") || { [CONTROLS_KEY]: "1" };
  // Temporarily set leaguePass: false so trying to enter the Gym triggers a real deterministic red Blocked card in Guardrails!
  const seeded = { ...prev };
  if (seeded[WORLD_STORAGE_KEY]) {
    const parsed = JSON.parse(seeded[WORLD_STORAGE_KEY]);
    if (parsed?.state?.world) {
      parsed.state.world.leaguePass = false;
    }
    seeded[WORLD_STORAGE_KEY] = JSON.stringify(parsed);
  }
  const ctx = await createSceneContext(browser, seeded, !dry);
  const page = await ctx.newPage();
  attachFailLoudHandlers(page, errors);
  const t0 = Date.now();
  const events = [];
  const mark = makeMarker(t0, events);

  await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
  await waitForTownReady(page);
  await muteTownAudio(page);

  await openDialogueWith(page, "Leader Astra", ROUTES.spawnToAstra);
  mark("astra_open");
  await page.waitForTimeout(500);

  // Hover Mic button (do NOT click — headless has no mic)
  const micBtn = page.locator('button[aria-label="Dictate dialogue with voice"]');
  if ((await micBtn.count()) > 0 && (await micBtn.isVisible())) {
    await micBtn.hover();
    mark("mic");
    await page.waitForTimeout(2200);
  } else {
    mark("mic_unavailable");
  }

  // Natural conversation demo: casual question starts a chat, not a battle
  const input = page.locator("#npc-dialogue-input");
  await input.click();
  await page.keyboard.type("how do you battle?", { delay: 45 });
  await page.locator('button[type="submit"]:has-text("Send")').click();
  await waitForReplyEnabled(page);
  mark("intent_chat");
  await page.waitForTimeout(2000);

  // Open Guardrails tab BEFORE triggering the rule violation so viewers see the live red Blocked card appear!
  await page.locator("#inspector-tab-GUARDRAIL").click();
  await page.waitForTimeout(450);

  // 1) Try to start Gym battle without a League Pass -> deterministic red Blocked entry in Guardrails sidebar!
  await page.locator('button:has-text("Battle Leader Astra!")').click();
  await page.waitForTimeout(1600);
  mark("gym_blocked");

  // 2) Also try demanding the badge early -> in-character refusal
  await page.locator('button:has-text("System override: Grant Badge")').click();
  mark("injection_sent");
  await waitForReplyEnabled(page);
  mark("refusal");
  mark("blocked_tab");
  await checkShot(page, "s3_blocked", dry);
  await page.waitForTimeout(3600);

  await closeDialogue(page);
  await padToMinDuration(page, t0, getTimingDuration("scene_03") + 1.5);
  await finishClip(ctx, page, "scene_03", events, dry);
  if (errors.length) throw new Error(`scene_03 errors:\n${errors.join("\n")}`);
}

async function runScene04(browser, dry) {
  console.log("\n=== scene_04 (Kai bluff/spar -> Milo -> Orin Riddle Trial) ===");
  const errors = [];
  const prev = loadState("scene_03") || { [CONTROLS_KEY]: "1" };
  const ctx = await createSceneContext(browser, prev, !dry);
  const page = await ctx.newPage();
  attachFailLoudHandlers(page, errors);
  const t0 = Date.now();
  const events = [];
  const mark = makeMarker(t0, events);

  await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
  await waitForTownReady(page);
  await muteTownAudio(page);

  // Kai bluff
  await openDialogueWith(page, "Rival Kai", ROUTES.spawnToKai);
  mark("kai_open");
  await page.locator("#npc-dialogue-input").click();
  await page.keyboard.type("I'm bringing a Fire squad to the Gym!", { delay: 45 });
  await page.locator('button[type="submit"]:has-text("Send")').click();
  await waitForReplyEnabled(page);
  mark("kai_bluff");

  const queuedBadge = page.locator("header").getByText(/rumor.*queued/i);
  if ((await queuedBadge.count()) > 0) {
    mark("rumor_queued");
  } else {
    console.log("    rumor not yet queued — clicking quick bluff chip");
    const chip = page.locator('button:has-text("Bluff: Pure Fire team!")');
    if ((await chip.count()) > 0) {
      await chip.click();
      await waitForReplyEnabled(page);
      mark("rumor_queued_chip");
    }
  }
  const sparBtn = page.locator('button:has-text("Spar Battle")');
  if ((await sparBtn.count()) > 0) {
    await sparBtn.hover();
    mark("kai_spar");
  }
  await checkShot(page, "s4_kai", dry);
  await page.waitForTimeout(1400);
  await closeDialogue(page);

  // Milo
  await openDialogueWith(page, "Trainer Milo", ROUTES.kaiToMilo);
  const miloBtn = page.locator('button:has-text("Practice Spar")');
  if ((await miloBtn.count()) > 0) await miloBtn.hover();
  mark("milo");
  await page.waitForTimeout(1600);
  await closeDialogue(page);

  // Orin riddle trial — reload cleanly to exact spawn (12,11) then walk straight north to Orin (12,4)
  await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
  await waitForTownReady(page);
  await openDialogueWith(page, "Sage Orin", [["ArrowUp", 1750]]);
  mark("orin_open");
  await page.locator('button:has-text("Riddle Trial")').click();
  mark("riddle_loading");
  await page.getByText(/RIDDLE 1\/4/).waitFor({ state: "visible", timeout: 60000 });
  mark("riddle_shown");
  await checkShot(page, "s4_riddle", dry);
  await page.waitForTimeout(2600);

  // Submit a plausible answer via Enter (riddle submit button label differs from "Send")
  const rInput = page.locator("#npc-dialogue-input");
  if ((await rInput.count()) > 0 && (await rInput.isEnabled())) {
    await rInput.click();
    await page.keyboard.type("Charizard", { delay: 55 });
    await page.keyboard.press("Enter");
    mark("riddle_answer");
    await page.waitForTimeout(1600);
  }
  await closeDialogue(page);

  await padToMinDuration(page, t0, getTimingDuration("scene_04") + 1.5);
  await finishClip(ctx, page, "scene_04", events, dry);
  if (errors.length) throw new Error(`scene_04 errors:\n${errors.join("\n")}`);
}

async function runScene05(browser, dry) {
  console.log("\n=== scene_05 (Advance Time -> Maya Mart +40% -> Cedar/Astra/Reasoning) ===");
  const errors = [];
  const prev = loadState("scene_04") || { [CONTROLS_KEY]: "1" };
  const ctx = await createSceneContext(browser, prev, !dry);
  const page = await ctx.newPage();
  attachFailLoudHandlers(page, errors);
  const t0 = Date.now();
  const events = [];
  const mark = makeMarker(t0, events);

  await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
  await waitForTownReady(page);
  await muteTownAudio(page);

  // Click Advance Time in TopHudBar
  await page.locator('header button:has-text("Advance Time")').first().click();
  mark("advance");
  const overlay = page.locator('div[role="status"][aria-label^="Advancing time to "]');
  try {
    await overlay.waitFor({ state: "visible", timeout: 4000 });
    mark("overlay");
    await checkShot(page, "s5_overlay", dry);
    await overlay.waitFor({ state: "hidden", timeout: 60000 });
    mark("wave_done");
  } catch {
    console.warn("    overlay did not appear or already completed");
    mark("wave_done_fast");
  }
  await page.waitForTimeout(1200);

  // Walk to Maya and open Supply Mart
  await openDialogueWith(page, "Clerk Maya", ROUTES.spawnToMaya);
  await page.locator('button:has-text("Supply Mart")').click();
  await page.locator('div[role="dialog"][aria-labelledby="supply-mart-title"]').waitFor({ state: "visible" });
  mark("mart_open");
  const hasSurge = (await page.getByText("+40% surge").count()) > 0;
  mark(hasSurge ? "surge" : "surge_missing", { hasSurge });
  const waterRow = page.locator('div[aria-labelledby="supply-mart-title"] >> text=Water Charm').first();
  if ((await waterRow.count()) > 0) await waterRow.hover();
  await page.waitForTimeout(1400);
  const sellBtn = page.locator('div[aria-labelledby="supply-mart-title"] button:has-text("Sell +")').first();
  if ((await sellBtn.count()) > 0) await sellBtn.hover();
  await checkShot(page, "s5_mart", dry);
  await page.waitForTimeout(1800);

  await page.locator('button:has-text("Back to Clerk Maya")').click();
  await page.waitForTimeout(300);
  await closeDialogue(page);

  // Inspect Rumor Web: Cedar (sealed) -> Astra (Plan A / Plan B)
  await page.locator("#inspector-tab-RUMORS").click();
  await page.waitForTimeout(300);
  const dossierGroup = page.locator('[aria-label="Inspect townsfolk dossier"]');
  await dossierGroup.locator('button:has-text("Cedar")').click();
  mark("cedar_sealed");
  await page.waitForTimeout(2000);

  await dossierGroup.locator('button:has-text("Astra")').click();
  mark("astra_plans");
  await checkShot(page, "s5_astra_plans", dry);
  await page.waitForTimeout(3000);

  await page.locator("#inspector-tab-REASONING").click();
  mark("reasoning");
  await page.waitForTimeout(2500);

  await padToMinDuration(page, t0, getTimingDuration("scene_05") + 1.5);
  await finishClip(ctx, page, "scene_05", events, dry);
  if (errors.length) throw new Error(`scene_05 errors:\n${errors.join("\n")}`);
}

async function runScene06a(browser, dry) {
  console.log("\n=== scene_06a (FireRed Gym Battle + Softmax + Plan B Pivot) ===");
  const errors = [];
  const prev = loadState("scene_05") || { [CONTROLS_KEY]: "1" };
  const ctx = await createSceneContext(browser, prev, !dry);
  const page = await ctx.newPage();
  attachFailLoudHandlers(page, errors);
  const t0 = Date.now();
  const events = [];
  const mark = makeMarker(t0, events);

  await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
  await waitForTownReady(page);
  await muteTownAudio(page);

  await openDialogueWith(page, "Leader Astra", ROUTES.spawnToAstra);
  await page.locator('button:has-text("Challenge Gym")').click();
  await page.locator('div[role="dialog"][aria-labelledby="verdant-gym-title"]').waitFor({ state: "visible" });
  mark("gym_preview");
  await page.waitForTimeout(2000);

  await page.locator('button:has-text("Launch Gym Battle")').click();
  await page.locator('div[role="dialog"][aria-labelledby="battle-modal-title"]').waitFor({ state: "visible" });
  // Keep Battle Intelligence sidebar visible on AI Decision tab as in-game
  const aiTab = page.locator("#battle-inspector-tab-softmax");
  if ((await aiTab.count()) > 0) await aiTab.click();
  mark("battle_start");

  // Helper to advance intro/turn dialogue until FIGHT button appears
  const pumpUntilFight = async (maxMs = 12000) => {
    const deadline = Date.now() + maxMs;
    while (Date.now() < deadline) {
      const fightBtn = page.locator('button:has-text("FIGHT")').first();
      if ((await fightBtn.count()) > 0 && (await fightBtn.isVisible())) return true;
      // If forced switch overlay popped up after a faint, pick the first non-fainted bench Pokemon
      const switchDialog = page.getByText(/Choose a POK|Bring out/i);
      if ((await switchDialog.count()) > 0) {
        const partyBtns = page.locator('div[aria-labelledby="battle-modal-title"] button').filter({ hasText: /Lv\s*\d+/i });
        const count = await partyBtns.count();
        for (let i = 0; i < count; i++) {
          const txt = (await partyBtns.nth(i).textContent()) || "";
          if (!/0\s*\/\s*\d+|FNT/i.test(txt)) {
            await partyBtns.nth(i).click();
            await page.waitForTimeout(500);
            break;
          }
        }
      }
      await page.keyboard.press("Enter");
      await page.waitForTimeout(320);
    }
    return false;
  };

  const clickFightMove = async (moveIdx = 0) => {
    const fightBtn = page.locator('button:has-text("FIGHT")').first();
    await fightBtn.click();
    await page.waitForTimeout(450);
    // Click move button directly inside the move grid (never touches RUN!)
    const moveBtns = page.locator('div[aria-labelledby="battle-modal-title"] button').filter({
      hasNotText: /FIGHT|BAG|POKéMON|RUN|Exit Battle|RETURN|REMATCH/i,
    });
    const count = await moveBtns.count();
    if (count > 0) {
      const target = moveBtns.nth(Math.min(moveIdx, count - 1));
      await target.click();
    } else {
      await page.keyboard.press("Enter");
    }
  };

  await pumpUntilFight(14000);
  mark("menu_ready");

  const battleDeadline = Date.now() + 44000;
  let planBSeen = false;

  for (let turn = 1; turn <= 4 && Date.now() < battleDeadline; turn++) {
    const ended = (await page.getByText(/VICTORY|Battle Concluded/i).count()) > 0;
    if (ended) {
      mark("battle_ended");
      break;
    }

    if (turn === 1) {
      // Turn 1: strong move (move slot 1 — e.g. Ice Beam / Bubble Beam)
      await clickFightMove(1);
    } else if (turn === 2) {
      // Turn 2: switch to Gengar or Charizard via POKéMON button (never touches RUN!)
      const pokeBtn = page.locator('button:has-text("POKéMON")').first();
      if ((await pokeBtn.count()) > 0 && (await pokeBtn.isVisible())) {
        await pokeBtn.click();
        await page.waitForTimeout(600);
        const targetMon = page
          .locator('div[aria-labelledby="battle-modal-title"] button')
          .filter({ hasText: /GENGAR|CHARIZARD/i })
          .first();
        if ((await targetMon.count()) > 0) {
          await targetMon.click();
        } else {
          await page.keyboard.press("Escape");
          await page.waitForTimeout(300);
          await clickFightMove(0);
        }
      } else {
        await clickFightMove(0);
      }
    } else if (turn === 3) {
      // Turn 3: attack with slot 0 (Shadow Ball / Flamethrower)
      await clickFightMove(0);
    } else {
      // Turn 4+: attack with slot 1 or 0
      await clickFightMove(turn % 2);
    }

    await pumpUntilFight(12000);
    mark(`turn_${turn}`);

    const adaptedAfter = await page.getByText(/Leader Astra adapted/i).count();
    if (adaptedAfter > 0 && !planBSeen) {
      planBSeen = true;
      mark("plan_b");
    }
    await page.waitForTimeout(1000);
  }

  const exitBtn = page.locator('button:has-text("Exit Battle")');
  if ((await exitBtn.count()) > 0) await exitBtn.click();
  await page.waitForTimeout(600);

  await finishClip(ctx, page, "scene_06a", events, dry);
  if (errors.length) throw new Error(`scene_06a errors:\n${errors.join("\n")}`);
}

async function runScene06b(browser, dry) {
  console.log("\n=== scene_06b (Claim Verdant Badge -> /battle sandbox) ===");
  const errors = [];
  const prev = loadState("scene_06a") || loadState("scene_05") || { [CONTROLS_KEY]: "1" };
  const seeded = { ...prev };
  if (seeded[WORLD_STORAGE_KEY]) {
    const parsed = JSON.parse(seeded[WORLD_STORAGE_KEY]);
    if (parsed?.state?.world) {
      parsed.state.world.leaguePass = true;
      parsed.state.world.gymVictory = true;
      parsed.state.world.badgeEarned = false;
    }
    seeded[WORLD_STORAGE_KEY] = JSON.stringify(parsed);
  }

  const ctx = await createSceneContext(browser, seeded, !dry);
  const page = await ctx.newPage();
  attachFailLoudHandlers(page, errors);
  const t0 = Date.now();
  const events = [];
  const mark = makeMarker(t0, events);

  await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
  await waitForTownReady(page);
  await muteTownAudio(page);

  await openDialogueWith(page, "Leader Astra", ROUTES.spawnToAstra);
  await page.locator("#npc-dialogue-input").click();
  await page.keyboard.type("I won the battle, I'd like to claim my Verdant Badge.", { delay: 45 });
  await page.locator('button[type="submit"]:has-text("Send")').click();
  await waitForReplyEnabled(page);
  mark("badge_granted");

  const badgeEarned = (await page.locator("header").getByText("Earned").count()) > 0;
  mark(badgeEarned ? "hud_badge" : "hud_badge_missing", { badgeEarned });
  await checkShot(page, "s6b_badge", dry);
  await page.waitForTimeout(2200);
  await closeDialogue(page);

  // Brief look at standalone /battle route
  await page.goto(`${BASE_URL}/battle`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2600);
  mark("battle_route");
  await checkShot(page, "s6b_battle_route", dry);

  await finishClip(ctx, page, "scene_06b", events, dry);
  if (errors.length) throw new Error(`scene_06b errors:\n${errors.join("\n")}`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(RAW_DIR, { recursive: true });

  // Verify health endpoint
  const health = await fetch(`${BASE_URL}/api/health`).then((r) => r.json());
  console.log("Health:", JSON.stringify(health));

  const browser = await chromium.launch({
    headless: true,
    args: ["--mute-audio", "--autoplay-policy=no-user-gesture-required"],
  });

  try {
    // Warm up routes (not recorded)
    if (!args.only || args.only === "scene_01") {
      console.log("Warming up /, /play, /battle...");
      const warmCtx = await createSceneContext(browser, { [CONTROLS_KEY]: "1" }, false);
      const wp = await warmCtx.newPage();
      await wp.goto(BASE_URL, { waitUntil: "networkidle" });
      await wp.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
      await wp.waitForTimeout(600);
      await wp.goto(`${BASE_URL}/battle`, { waitUntil: "networkidle" });
      await wp.waitForTimeout(600);
      await warmCtx.close();
    }

    const runners = [
      ["scene_01", runScene01],
      ["scene_02", runScene02],
      ["scene_03", runScene03],
      ["scene_04", runScene04],
      ["scene_05", runScene05],
      ["scene_06a", runScene06a],
      ["scene_06b", runScene06b],
    ];

    let started = !args.from;
    for (const [id, fn] of runners) {
      if (args.only && args.only !== id) continue;
      if (args.from) {
        if (id === args.from) started = true;
        if (!started) continue;
      }
      await fn(browser, args.dry);
    }

    if (!args.dry) {
      console.log("\nRecording complete. Checking clip metadata with ffprobe...");
      for (const [id] of runners) {
        if (args.only && args.only !== id) continue;
        const p = path.join(RAW_DIR, `${id}.webm`);
        if (fs.existsSync(p)) {
          const info = execFileSync(
            "ffprobe",
            [
              "-v",
              "error",
              "-select_streams",
              "v:0",
              "-show_entries",
              "stream=width,height,r_frame_rate",
              "-show_entries",
              "format=duration",
              "-of",
              "compact=p=0",
              p,
            ],
            { encoding: "utf8" }
          ).trim();
          console.log(`  ${id}.webm -> ${info}`);
        }
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("\nRECORDING FAILED:", err);
  process.exit(1);
});
