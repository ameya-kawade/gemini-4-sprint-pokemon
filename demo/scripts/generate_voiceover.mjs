#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const DEMO_DIR = path.join(REPO_ROOT, "demo");
const RAW_DIR = path.join(DEMO_DIR, "raw");
const SHOTLIST_PATH = path.join(DEMO_DIR, "SHOTLIST.json");
const VENV_PY = path.join(DEMO_DIR, ".venv/bin/python");
const EDGE_TTS_BIN = path.join(DEMO_DIR, ".venv/bin/edge-tts");
const GAP_SEC = 0.22;

function parseArgs(argv) {
  const args = { only: null, engine: "kokoro", voice: "am_michael", speed: 1.0 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--only" && argv[i + 1]) args.only = argv[++i];
    else if (a === "--engine" && argv[i + 1]) args.engine = argv[++i];
    else if (a === "--voice" && argv[i + 1]) args.voice = argv[++i];
    else if (a === "--speed" && argv[i + 1]) args.speed = Number(argv[++i]);
  }
  return args;
}

function ffprobeDuration(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" }
  ).trim();
  const sec = Number(out);
  if (!Number.isFinite(sec) || sec <= 0) {
    throw new Error(`Invalid duration for ${filePath}: "${out}"`);
  }
  return sec;
}

function synthKokoro(textPath, outWav, voice, speed) {
  const res = spawnSync(
    "npx",
    [
      "hyperframes",
      "tts",
      textPath,
      "--voice",
      voice,
      "--speed",
      String(speed),
      "--output",
      outWav,
    ],
    {
      cwd: REPO_ROOT,
      env: { ...process.env, HYPERFRAMES_PYTHON: VENV_PY },
      stdio: "inherit",
    }
  );
  if (res.status !== 0 || !fs.existsSync(outWav)) {
    throw new Error(`Kokoro TTS failed (status ${res.status})`);
  }
}

function synthEdgeFallback(text, outWav, voice = "en-US-AndrewNeural") {
  if (!fs.existsSync(EDGE_TTS_BIN)) {
    throw new Error(`edge-tts not installed at ${EDGE_TTS_BIN}`);
  }
  const mp3 = outWav.replace(/\.wav$/, ".mp3");
  execFileSync(
    EDGE_TTS_BIN,
    ["--voice", voice, "--text", text, "--write-media", mp3],
    { stdio: "inherit" }
  );
  execFileSync(
    "ffmpeg",
    ["-y", "-i", mp3, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", outWav],
    { stdio: "pipe" }
  );
}

function normalizeTwoPass(inputWav, outputWav) {
  const probe = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-i",
      inputWav,
      "-af",
      "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" }
  );
  const stderr = probe.stderr || "";
  const match = stderr.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  if (!match) {
    throw new Error(`loudnorm pass 1 JSON not found:\n${stderr.slice(-600)}`);
  }
  const stats = JSON.parse(match[0]);
  const filter = [
    "loudnorm=I=-14:TP=-1.0:LRA=11",
    `measured_I=${stats.input_i}`,
    `measured_TP=${stats.input_tp}`,
    `measured_LRA=${stats.input_lra}`,
    `measured_thresh=${stats.input_thresh}`,
    `offset=${stats.target_offset}`,
    "linear=true",
  ].join(":");

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-i",
      inputWav,
      "-af",
      filter,
      "-ar",
      "48000",
      "-ac",
      "1",
      "-c:a",
      "pcm_s16le",
      outputWav,
    ],
    { stdio: "pipe" }
  );
}

function main() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  const args = parseArgs(process.argv.slice(2));
  const shotlist = JSON.parse(fs.readFileSync(SHOTLIST_PATH, "utf8"));
  const masterWav = path.join(RAW_DIR, "voiceover.wav");

  if (args.engine === "human") {
    if (!fs.existsSync(masterWav)) {
      throw new Error(`Expected existing ${masterWav} for --engine human`);
    }
    const tmpCopy = path.join(RAW_DIR, "voiceover_raw.wav");
    fs.copyFileSync(masterWav, tmpCopy);
    normalizeTwoPass(tmpCopy, masterWav);
    const totalSec = ffprobeDuration(masterWav);
    const totalTarget = shotlist.reduce((s, x) => s + x.target_seconds, 0);
    let cursor = 0;
    const scenes = shotlist.map((s) => {
      const dur = Number(((s.target_seconds / totalTarget) * totalSec).toFixed(3));
      const row = {
        scene_id: s.scene_id,
        start_sec: Number(cursor.toFixed(3)),
        end_sec: Number((cursor + dur).toFixed(3)),
        duration_sec: dur,
      };
      cursor += dur;
      return row;
    });
    fs.writeFileSync(
      path.join(RAW_DIR, "timing_map.json"),
      JSON.stringify({ engine: "human", total_sec: Number(totalSec.toFixed(3)), gap_sec: 0, scenes }, null, 2)
    );
    console.warn("WARNING: --engine human uses proportional scene timings from SHOTLIST target_seconds.");
    console.log(`Normalized human voiceover: ${totalSec.toFixed(2)}s`);
    return;
  }

  let activeEngine = args.engine;
  for (const scene of shotlist) {
    if (args.only && scene.scene_id !== args.only) continue;
    const txtPath = path.join(RAW_DIR, `tts_${scene.scene_id}.txt`);
    const outWav = path.join(RAW_DIR, `vo_${scene.scene_id}.wav`);
    fs.writeFileSync(txtPath, scene.narration_text.trim() + "\n", "utf8");
    console.log(`\n[${scene.scene_id}] Synthesizing (${activeEngine}, voice=${args.voice}, speed=${args.speed})...`);
    if (activeEngine === "kokoro") {
      try {
        synthKokoro(txtPath, outWav, args.voice, args.speed);
      } catch (err) {
        console.warn(`Kokoro failed on ${scene.scene_id}, falling back to edge-tts: ${err.message}`);
        activeEngine = "edge";
        synthEdgeFallback(scene.narration_text.trim(), outWav);
      }
    } else {
      synthEdgeFallback(scene.narration_text.trim(), outWav, args.voice.startsWith("en-") ? args.voice : "en-US-AndrewNeural");
    }
  }

  // Ensure every clip exists, standardize to 24kHz mono, measure, concat with 0.22s silence
  const silenceWav = path.join(RAW_DIR, "silence_gap.wav");
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-f",
      "lavfi",
      "-i",
      `anullsrc=r=24000:cl=mono`,
      "-t",
      String(GAP_SEC),
      "-c:a",
      "pcm_s16le",
      silenceWav,
    ],
    { stdio: "pipe" }
  );

  const concatList = [];
  const scenes = [];
  let cursor = 0;

  for (let i = 0; i < shotlist.length; i++) {
    const scene = shotlist[i];
    const wav = path.join(RAW_DIR, `vo_${scene.scene_id}.wav`);
    if (!fs.existsSync(wav)) {
      throw new Error(`Missing beat audio: ${wav}`);
    }
    const normBeat = path.join(RAW_DIR, `vo_${scene.scene_id}_24k.wav`);
    execFileSync(
      "ffmpeg",
      ["-y", "-hide_banner", "-i", wav, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", normBeat],
      { stdio: "pipe" }
    );
    const dur = ffprobeDuration(normBeat);
    const gap = i < shotlist.length - 1 ? GAP_SEC : 0;
    const totalSceneDur = dur + gap;
    scenes.push({
      scene_id: scene.scene_id,
      start_sec: Number(cursor.toFixed(3)),
      end_sec: Number((cursor + totalSceneDur).toFixed(3)),
      duration_sec: Number(totalSceneDur.toFixed(3)),
      speech_sec: Number(dur.toFixed(3)),
    });
    cursor += totalSceneDur;
    concatList.push(`file '${normBeat}'`);
    if (gap > 0) concatList.push(`file '${silenceWav}'`);
    console.log(`  ${scene.scene_id}: speech=${dur.toFixed(2)}s (+${gap}s gap)`);
  }

  const listPath = path.join(RAW_DIR, "concat_list.txt");
  fs.writeFileSync(listPath, concatList.join("\n") + "\n", "utf8");

  const rawMaster = path.join(RAW_DIR, "voiceover_raw.wav");
  execFileSync(
    "ffmpeg",
    ["-y", "-hide_banner", "-f", "concat", "-safe", "0", "-i", listPath, "-c:a", "pcm_s16le", rawMaster],
    { stdio: "pipe" }
  );

  normalizeTwoPass(rawMaster, masterWav);
  const totalSec = ffprobeDuration(masterWav);

  fs.writeFileSync(
    path.join(RAW_DIR, "timing_map.json"),
    JSON.stringify(
      {
        engine: activeEngine,
        voice: args.voice,
        speed: args.speed,
        gap_sec: GAP_SEC,
        total_sec: Number(totalSec.toFixed(3)),
        scenes,
      },
      null,
      2
    )
  );
  console.log(`\nDONE: ${masterWav} (${totalSec.toFixed(2)}s) | timing_map.json written.`);
}

main();
