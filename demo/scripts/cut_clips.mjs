#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const RAW_DIR = path.join(REPO_ROOT, "demo/raw");
const CLIPS_DIR = path.join(REPO_ROOT, "demo/hyperframes/assets/clips");
const TIMING_PATH = path.join(RAW_DIR, "timing_map.json");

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
  const n = Number(out);
  if (!Number.isFinite(n) || n <= 0) {
    // WebM recorded by Playwright sometimes lacks container duration; fallback to stream/packet count
    const out2 = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-count_packets",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=nb_read_packets,r_frame_rate",
        "-of",
        "csv=p=0",
        filePath,
      ],
      { encoding: "utf8" }
    ).trim();
    const [rateStr, pktStr] = out2.split(",");
    const [num, den] = (rateStr || "25/1").split("/").map(Number);
    const fps = den ? num / den : 25;
    const pkts = Number(pktStr || 0);
    if (pkts > 0 && fps > 0) return pkts / fps;
    throw new Error(`Could not determine duration of ${filePath}`);
  }
  return n;
}

function normalizeWebmToMp4(srcWebm, tmpMp4) {
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-i",
      srcWebm,
      "-an",
      "-vf",
      "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#ece6d8,fps=30",
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "16",
      "-pix_fmt",
      "yuv420p",
      tmpMp4,
    ],
    { stdio: "pipe" }
  );
  return ffprobeDuration(tmpMp4);
}

function fitToDuration(srcMp4, outMp4, targetSec) {
  const srcDur = ffprobeDuration(srcMp4);
  const ratio = targetSec / srcDur;
  // Smoothly time-scale (setpts) so gameplay flows across the full narration without long static holds
  let vf;
  if (ratio <= 1.0) {
    const speedFactor = Math.max(0.45, ratio);
    vf = `setpts=${speedFactor.toFixed(5)}*PTS,fps=30`;
  } else {
    const slowFactor = Math.min(2.4, ratio);
    const scaledDur = srcDur * slowFactor;
    if (scaledDur < targetSec) {
      const padSec = targetSec - scaledDur + 0.2;
      vf = `setpts=${slowFactor.toFixed(5)}*PTS,tpad=stop_mode=clone:stop_duration=${padSec.toFixed(3)},fps=30`;
    } else {
      vf = `setpts=${slowFactor.toFixed(5)}*PTS,fps=30`;
    }
  }

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-i",
      srcMp4,
      "-an",
      "-vf",
      vf,
      "-t",
      targetSec.toFixed(3),
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "16",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outMp4,
    ],
    { stdio: "pipe" }
  );
  const finalDur = ffprobeDuration(outMp4);
  console.log(`  ${path.basename(outMp4)}: src=${srcDur.toFixed(2)}s -> target=${targetSec.toFixed(2)}s (actual=${finalDur.toFixed(2)}s, factor=${(srcDur / targetSec).toFixed(2)}x)`);
}

function main() {
  fs.mkdirSync(CLIPS_DIR, { recursive: true });
  const timing = JSON.parse(fs.readFileSync(TIMING_PATH, "utf8"));
  const tmpDir = path.join(RAW_DIR, "cut_tmp");
  fs.mkdirSync(tmpDir, { recursive: true });

  for (const scene of timing.scenes) {
    const id = scene.scene_id;
    if (id === "scene_07" || id === "scene_08") continue;

    if (id === "scene_06") {
      const wA = path.join(RAW_DIR, "scene_06a.webm");
      const wB = path.join(RAW_DIR, "scene_06b.webm");
      const mA = path.join(tmpDir, "scene_06a.mp4");
      const mB = path.join(tmpDir, "scene_06b.mp4");
      const durA = normalizeWebmToMp4(wA, mA);
      const durB = normalizeWebmToMp4(wB, mB);
      // Allocate ~70% to battle + Softmax + Plan B, ~30% to Verdant Badge + /battle route
      const targetA = Number((scene.duration_sec * 0.68).toFixed(3));
      const targetB = Number((scene.duration_sec - targetA).toFixed(3));
      const fitA = path.join(tmpDir, "scene_06a_fit.mp4");
      const fitB = path.join(tmpDir, "scene_06b_fit.mp4");
      fitToDuration(mA, fitA, targetA);
      fitToDuration(mB, fitB, targetB);
      const list = path.join(tmpDir, "s6_concat.txt");
      fs.writeFileSync(list, `file '${fitA}'\nfile '${fitB}'\n`, "utf8");
      const out6 = path.join(CLIPS_DIR, "scene_06.mp4");
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-hide_banner",
          "-f",
          "concat",
          "-safe",
          "0",
          "-i",
          list,
          "-c",
          "copy",
          "-movflags",
          "+faststart",
          out6,
        ],
        { stdio: "pipe" }
      );
      console.log(`  scene_06.mp4 combined (rawA=${durA.toFixed(1)}s, rawB=${durB.toFixed(1)}s -> ${ffprobeDuration(out6).toFixed(2)}s)`);
      continue;
    }

    const srcWebm = path.join(RAW_DIR, `${id}.webm`);
    if (!fs.existsSync(srcWebm)) {
      throw new Error(`Missing raw clip: ${srcWebm}`);
    }
    const tmpMp4 = path.join(tmpDir, `${id}_norm.mp4`);
    normalizeWebmToMp4(srcWebm, tmpMp4);
    const outMp4 = path.join(CLIPS_DIR, `${id}.mp4`);
    fitToDuration(tmpMp4, outMp4, scene.duration_sec);
  }

  // Copy voiceover.wav into hyperframes/assets/
  fs.copyFileSync(
    path.join(RAW_DIR, "voiceover.wav"),
    path.join(REPO_ROOT, "demo/hyperframes/assets/voiceover.wav")
  );
  console.log("Copied voiceover.wav -> demo/hyperframes/assets/voiceover.wav");
}

main();
