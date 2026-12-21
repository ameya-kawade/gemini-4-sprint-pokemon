#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const TRANSCRIPT_PATH = path.resolve(import.meta.dirname, "../raw/transcript.json");
const words = JSON.parse(fs.readFileSync(TRANSCRIPT_PATH, "utf8"));

const SINGLE_FIXES = new Map([
  ["pto", "P to"],
  ["hytrust", "high-trust"],
  ["oren", "Orin"],
  ["xitems", "X-Items"],
  ["xitems.", "X-Items."],
  ["handle's", "handles"],
  ["js15,", "15,"],
  ["pokemon", "Pokémon"],
  ["pokémon", "Pokémon"],
  ["firered", "FireRed"],
  ["softmax", "Softmax"],
  ["blocked", "BLOCKED"],
  ["blocked,", "BLOCKED,"],
  ["npcs", "NPCs"],
  ["stab,", "STAB,"],
  ["ema", "EMA"],
  ["grok", "Groq"],
  ["groq", "Groq"],
  ["tau", "tau"],
  ["verdant", "Verdant"],
  ["astra", "Astra"],
  ["astra.", "Astra."],
  ["cedar", "Cedar"],
  ["maya's", "Maya's"],
  ["kai", "Kai"],
  ["milo", "Milo"],
  ["phaser", "Phaser"],
  ["gemini", "Gemini"],
]);

for (const w of words) {
  const raw = String(w.text ?? "");
  const exact = SINGLE_FIXES.get(raw.toLowerCase());
  if (exact) {
    w.text = exact;
    continue;
  }
  const m = raw.match(/^([^a-zA-Z0-9']*)([a-zA-Z0-9'-]+)([^a-zA-Z0-9']*)$/);
  if (m) {
    const rep = SINGLE_FIXES.get(m[2].toLowerCase());
    if (rep) w.text = `${m[1]}${rep}${m[3]}`;
  }
}

// Multi-token fixes
for (let i = 0; i < words.length; i++) {
  const cur = (k) => (words[i + k]?.text ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (cur(0) === "advanced" && cur(1) === "time") {
    words[i].text = "Advance";
  }
  if (cur(0) === "fire" && cur(1) === "red") {
    words[i].text = "FireRed";
    words[i + 1].text = "";
  }
  if (cur(0) === "next" && cur(1) === "15") {
    words[i].text = "Next.js";
  }
  if (cur(0) === "cloud" && cur(1) === "run") {
    words[i].text = "Cloud";
    words[i + 1].text = "Run";
  }
  if (cur(0) === "plan" && cur(1) === "and" && cur(2) === "plan") {
    words[i].text = "Plan A";
  }
  if (cur(0) === "plan" && cur(1) === "to" && cur(2) === "plan") {
    words[i].text = "Plan A";
  }
  if (cur(0) === "plan" && cur(1) === "b") {
    words[i].text = "Plan";
  }
  if (cur(0) === "secret" && cur(1) === "lab" && cur(2) === "squad") {
    words[i].text = "secretLabSquad,";
    words[i + 1].text = "";
    words[i + 2].text = "";
  }
  if (cur(0) === "gemini" && cur(1) === "helium") {
    words[i].text = "gemini-helium";
    words[i + 1].text = "";
  }
  if (cur(0) === "gemini" && cur(1) === "four" && cur(2) === "neon") {
    words[i].text = "Gemini 4";
    words[i + 1].text = "";
    words[i + 2].text = "Neon";
  }
  if (cur(0) === "gemini" && cur(1) === "transcribe" && cur(2) === "one") {
    words[i].text = "gemini-transcribe-1";
    words[i + 1].text = "";
    words[i + 2].text = "";
  }
  if (cur(0) === "neon" && cur(1) === "drive") {
    words[i + 1].text = "drives";
  }
  if (cur(0) === "badge" && cur(1) === "and" && cur(2) === "bluff") {
    words[i].text = "Badge";
    words[i + 1].text = "&";
    words[i + 2].text = words[i + 2].text.replace(/bluff/i, "Bluff");
  }
}

const cleaned = words.filter((w) => w.text && w.text.trim().length > 0);
fs.writeFileSync(TRANSCRIPT_PATH, JSON.stringify(cleaned, null, 2) + "\n", "utf8");
console.log(`Cleaned transcript: ${cleaned.length} words.`);
