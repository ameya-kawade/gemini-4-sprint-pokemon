#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const RAW_DIR = path.join(REPO_ROOT, "demo/raw");
const HF_DIR = path.join(REPO_ROOT, "demo/hyperframes");
const COMP_DIR = path.join(HF_DIR, "compositions");
const TIMING_PATH = path.join(RAW_DIR, "timing_map.json");
const TRANSCRIPT_PATH = path.join(RAW_DIR, "transcript.json");
const SHOTLIST_PATH = path.join(REPO_ROOT, "demo/SHOTLIST.json");

const COMMON_FONT_CSS = `
@font-face {
  font-family: "m5x7";
  src: url("assets/fonts/m5x7.ttf") format("truetype");
  font-weight: normal;
  font-style: normal;
  font-display: swap;
}
`;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildFootageScene(sceneId, duration, callout, subtitle, zoomPlan) {
  const dur = duration.toFixed(3);
  const fadeOutAt = Math.max(0.5, duration - 0.35).toFixed(3);
  const badgeEnd = Math.max(0.5, duration - 0.35).toFixed(3);

  // Build smooth GSAP zoom/pan keyframes on inner wrapper (never on .clip directly)
  const zoomTweens = zoomPlan
    .map((z) => {
      const t0 = Math.min(duration - 0.8, Math.max(0.2, z.t * duration));
      const d = Math.min(z.dur, duration - t0 - 0.3);
      if (d <= 0.2) return "";
      return `tl.to("#${sceneId}-stage", { scale: ${z.scale}, x: ${z.x}, y: ${z.y}, duration: ${d.toFixed(2)}, ease: "power2.inOut", overwrite: "auto" }, ${t0.toFixed(2)});`;
    })
    .filter(Boolean)
    .join("\n      ");

  return `<template>
  <style>
    ${COMMON_FONT_CSS}
    #root {
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: #ece6d8;
      font-family: "Inter", sans-serif;
    }
    #${sceneId}-stage {
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      transform-origin: center center;
    }
    #${sceneId}-video {
      position: absolute;
      left: 0;
      top: 0;
      width: 1920px;
      height: 1080px;
      object-fit: contain;
    }
    #${sceneId}-callout-wrap {
      position: absolute;
      left: 64px;
      bottom: 132px;
      z-index: 20;
      pointer-events: none;
    }
    #${sceneId}-callout {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      padding: 12px 22px;
      border-radius: 14px;
      background: #faf7f0;
      border: 2px solid #b9ad94;
      box-shadow: 0 12px 28px rgba(26, 36, 31, 0.24);
    }
    .badge-dot {
      width: 12px;
      height: 12px;
      border-radius: 999px;
      background: #1d8a56;
      flex-shrink: 0;
    }
    .badge-title {
      font-family: "m5x7", monospace;
      font-size: 38px;
      line-height: 0.9;
      letter-spacing: 0.03em;
      color: #1a241f;
    }
    .badge-sub {
      font-family: "Inter", sans-serif;
      font-size: 16px;
      font-weight: 600;
      color: #44544c;
      border-left: 1.5px solid #dad1be;
      padding-left: 14px;
    }
  </style>
  <div id="root" data-composition-id="${sceneId}" data-width="1920" data-height="1080">
    <div id="${sceneId}-stage">
      <video
        id="${sceneId}-video"
        class="clip"
        src="assets/clips/${sceneId}.mp4"
        data-start="0"
        data-duration="${dur}"
        data-track-index="0"
        muted
        playsinline
      ></video>
    </div>
    <div id="${sceneId}-callout-wrap" data-layout-allow-overlap="true">
      <div id="${sceneId}-callout">
        <span class="badge-dot"></span>
        <span class="badge-title">${escapeHtml(callout)}</span>
        <span class="badge-sub">${escapeHtml(subtitle)}</span>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#${sceneId}-stage", { scale: 1.0, x: 0, y: 0 }, { scale: 1.04, x: 0, y: -12, duration: ${dur}, ease: "none" }, 0);
    ${zoomTweens}
    tl.fromTo("#${sceneId}-callout", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, 0.25);
    tl.to("#${sceneId}-callout", { opacity: 0, y: 12, duration: 0.28, ease: "power2.in" }, ${badgeEnd});
    tl.to("#${sceneId}-stage", { opacity: 0.94, duration: 0.25 }, ${fadeOutAt});
    window.__timelines["${sceneId}"] = tl;
  </script>
</template>
`;
}

function buildArchitectureScene(duration) {
  const dur = duration.toFixed(3);
  return `<template>
  <style>
    ${COMMON_FONT_CSS}
    #root {
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: #ece6d8;
      color: #1a241f;
      font-family: "Inter", sans-serif;
      padding: 58px 86px 136px 86px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .arch-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      border-bottom: 2px solid #b9ad94;
      padding-bottom: 14px;
    }
    .arch-title {
      font-family: "m5x7", monospace;
      font-size: 62px;
      line-height: 0.9;
      color: #1a241f;
      letter-spacing: 0.03em;
    }
    .arch-kicker {
      font-size: 20px;
      font-weight: 700;
      color: #0f5634;
      background: rgba(29, 138, 86, 0.14);
      border: 1.5px solid #1d8a56;
      border-radius: 10px;
      padding: 6px 16px;
    }
    .arch-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      flex: 1;
    }
    .arch-card {
      background: #faf7f0;
      border: 2px solid #b9ad94;
      border-radius: 18px;
      padding: 24px 28px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      box-shadow: 0 12px 26px rgba(26, 36, 31, 0.12);
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .card-title {
      font-family: "m5x7", monospace;
      font-size: 40px;
      line-height: 0.95;
      color: #1a241f;
    }
    .tag {
      font-family: "JetBrains Mono", monospace;
      font-size: 14px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 8px;
    }
    .tag-green { background: rgba(29, 138, 86, 0.14); color: #0f5634; }
    .tag-brass { background: rgba(184, 124, 24, 0.16); color: #7a4b06; }
    .tag-red { background: rgba(201, 59, 43, 0.14); color: #8f2116; }
    .tag-teal { background: rgba(39, 120, 130, 0.14); color: #17525a; }
    .model-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      background: #f2ece0;
      border: 1.5px solid #dad1be;
      border-radius: 10px;
      font-size: 17px;
      color: #1a241f;
    }
    .mono {
      font-family: "JetBrains Mono", monospace;
      font-weight: 700;
      font-size: 16px;
    }
    .pipe-steps {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-top: 4px;
    }
    .pipe-node {
      flex: 1;
      text-align: center;
      padding: 14px 8px;
      border-radius: 12px;
      background: #ffffff;
      border: 2px solid #b9ad94;
      font-size: 15px;
      font-weight: 700;
      color: #1a241f;
    }
    .pipe-node span {
      display: block;
      margin-top: 4px;
      font-size: 13px;
      font-weight: 500;
      color: #44544c;
    }
    .pipe-arrow {
      font-size: 22px;
      font-weight: 800;
      color: #1d8a56;
    }
    .formula-box {
      background: #ffffff;
      border: 2px solid #b87c18;
      border-radius: 12px;
      padding: 14px 18px;
      font-family: "JetBrains Mono", monospace;
      font-size: 17px;
      font-weight: 700;
      color: #1a241f;
      text-align: center;
    }
    .pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .pill {
      padding: 7px 14px;
      border-radius: 10px;
      background: #f2ece0;
      border: 1.5px solid #b9ad94;
      font-size: 15px;
      font-weight: 600;
      color: #1a241f;
    }
  </style>
  <div id="root" data-composition-id="scene_07" data-width="1920" data-height="1080">
    <div id="arch-hdr" class="arch-header">
      <div class="arch-title">HOW BADGE &amp; BLUFF WORKS</div>
      <div class="arch-kicker">GEMINI 4 · FAIR RULES · GOOGLE CLOUD RUN</div>
    </div>

    <div class="arch-grid">
      <div id="arch-c1" class="arch-card">
        <div class="card-head">
          <div class="card-title">1. RIGHT GEMINI MODEL FOR EACH JOB</div>
          <span class="tag tag-green">FAST + SMART + VOICE</span>
        </div>
        <div class="model-row"><span class="mono">Everyday Chat &amp; Gossip</span><span>Fast Gemini responses for lively town talk</span></div>
        <div class="model-row"><span class="mono">Gym Plans &amp; Riddles</span><span>Deeper reasoning for Astra &amp; Sage Orin</span></div>
        <div class="model-row"><span class="mono">Voice Input</span><span>Speak directly to any character in town</span></div>
        <div class="model-row"><span class="mono">Built-In Backup</span><span>Stays smooth and playable even offline</span></div>
      </div>

      <div id="arch-c2" class="arch-card">
        <div class="card-head">
          <div class="card-title">2. FAIR RULES &amp; PRIVATE SECRETS</div>
          <span class="tag tag-red">AUTOMATIC CHECKS</span>
        </div>
        <div class="pipe-steps">
          <div class="pipe-node">Private View<span>Only sees own world</span></div>
          <div class="pipe-arrow">&rarr;</div>
          <div class="pipe-node">Understands Intent<span>Chat vs. Action</span></div>
          <div class="pipe-arrow">&rarr;</div>
          <div class="pipe-node">Rule Check<span>Protects gold &amp; badges</span></div>
          <div class="pipe-arrow">&rarr;</div>
          <div class="pipe-node">Safe Update<span>Live audit feed</span></div>
        </div>
        <div class="pill-row">
          <span class="pill">Only Prof. Cedar sees your squad</span>
          <span class="pill">Fair 50% shop buybacks</span>
          <span class="pill">Cannot skip Gym rules</span>
        </div>
      </div>

      <div id="arch-c3" class="arch-card">
        <div class="card-head">
          <div class="card-title">3. EVOLVING TRUST &amp; ADAPTIVE BATTLES</div>
          <span class="tag tag-brass">PLAN A &rarr; PLAN B</span>
        </div>
        <div class="formula-box">Rumors + Shop Trends + Practice Habits &rarr; Live Battle Strategy</div>
        <div class="pill-row">
          <span class="pill">Astra trusts Milo over Kai</span>
          <span class="pill">False tips lower source trust</span>
          <span class="pill">Adapts to your fighting style</span>
          <span class="pill">Mid-battle Plan B pivot</span>
        </div>
      </div>

      <div id="arch-c4" class="arch-card">
        <div class="card-head">
          <div class="card-title">4. LIVE ON GOOGLE CLOUD RUN</div>
          <span class="tag tag-teal">PRODUCTION READY</span>
        </div>
        <div class="model-row"><span class="mono">Lightweight Container</span><span>Fast Next.js 15 + Phaser 4.3 web app</span></div>
        <div class="model-row"><span class="mono">Always Ready</span><span>Automatic health checks &amp; scaling</span></div>
        <div class="model-row"><span class="mono">Play in Browser</span><span>No installs needed — jump right in</span></div>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#arch-hdr", { opacity: 0, y: -18 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 0.1);
    tl.fromTo("#arch-c1", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 0.4);
    tl.fromTo("#arch-c2", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 4.2);
    tl.fromTo("#arch-c3", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 7.4);
    tl.fromTo("#arch-c4", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, 10.6);
    // Subtle continuous life so no 3s static hold
    tl.to("#arch-c1", { scale: 1.015, duration: 2.5, yoyo: true, repeat: 1, ease: "sine.inOut" }, 1.2);
    tl.to("#arch-c2", { scale: 1.015, duration: 2.5, yoyo: true, repeat: 1, ease: "sine.inOut" }, 7.0);
    tl.to("#arch-c3", { scale: 1.015, duration: 2.5, yoyo: true, repeat: 1, ease: "sine.inOut" }, 12.2);
    tl.to("#arch-c4", { scale: 1.015, duration: 2.5, yoyo: true, repeat: 1, ease: "sine.inOut" }, 16.5);
    tl.to("#root", { opacity: 0.98, duration: ${dur}, ease: "none" }, 0);
    window.__timelines["scene_07"] = tl;
  </script>
</template>
`;
}

function buildClosingScene(duration) {
  const dur = duration.toFixed(3);
  return `<template>
  <style>
    ${COMMON_FONT_CSS}
    #root {
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: #ece6d8;
      color: #1a241f;
      font-family: "Inter", sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 64px 110px 140px 110px;
      gap: 28px;
    }
    .close-card {
      width: 100%;
      max-width: 1480px;
      background: #faf7f0;
      border: 3px solid #b9ad94;
      border-radius: 26px;
      padding: 46px 56px;
      box-shadow: 0 22px 48px rgba(26, 36, 31, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 24px;
    }
    .close-eyebrow {
      font-family: "JetBrains Mono", monospace;
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0f5634;
      background: rgba(29, 138, 86, 0.14);
      border: 1.5px solid #1d8a56;
      padding: 6px 18px;
      border-radius: 999px;
    }
    .close-title {
      font-family: "m5x7", monospace;
      font-size: 112px;
      line-height: 0.85;
      color: #1a241f;
      letter-spacing: 0.04em;
    }
    .close-tagline {
      font-size: 26px;
      font-weight: 600;
      color: #44544c;
      max-width: 980px;
    }
    .impact-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      width: 100%;
      margin-top: 6px;
    }
    .impact-pill {
      background: #f2ece0;
      border: 1.5px solid #dad1be;
      border-radius: 14px;
      padding: 14px 16px;
      font-size: 16px;
      font-weight: 700;
      color: #1a241f;
    }
    .impact-pill span {
      display: block;
      margin-top: 4px;
      font-size: 13px;
      font-weight: 500;
      color: #44544c;
    }
    .stack-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      margin-top: 4px;
    }
    .stack-pill {
      font-family: "JetBrains Mono", monospace;
      font-size: 16px;
      font-weight: 700;
      padding: 8px 18px;
      border-radius: 10px;
      background: #1d8a56;
      color: #faf7f0;
    }
    .model-pill {
      font-family: "JetBrains Mono", monospace;
      font-size: 14px;
      font-weight: 700;
      padding: 8px 16px;
      border-radius: 10px;
      background: rgba(184, 124, 24, 0.14);
      border: 1.5px solid #b87c18;
      color: #7a4b06;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .model-pill small {
      font-family: "Inter", sans-serif;
      font-size: 12px;
      font-weight: 500;
      color: #44544c;
    }
    .row-label {
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #617068;
      align-self: center;
      margin-right: 4px;
    }
    .links-row {
      display: flex;
      gap: 24px;
      margin-top: 6px;
      font-family: "JetBrains Mono", monospace;
      font-size: 16px;
      color: #44544c;
    }
    .link-box {
      padding: 8px 18px;
      border-radius: 10px;
      border: 1.5px solid #b9ad94;
      background: #ffffff;
      color: #1a241f;
    }
  </style>
  <div id="root" data-composition-id="scene_08" data-width="1920" data-height="1080">
    <div id="close-card" class="close-card">
      <div id="close-eyebrow" class="close-eyebrow">GEMINI 4 SPRINTS · GAMING TRACK</div>
      <div id="close-title" class="close-title">BADGE &amp; BLUFF</div>
      <div id="close-tag" class="close-tagline">A Pokémon Town Where NPCs Gossip, Bluff, and Adapt.</div>

      <div id="close-impact" class="impact-grid">
        <div class="impact-pill">Own Perspective<span>Characters only know what they see</span></div>
        <div class="impact-pill">Evolving Trust<span>False sources lose credibility</span></div>
        <div class="impact-pill">Fair Game Rules<span>No character can be tricked</span></div>
        <div class="impact-pill">Adaptive Battles<span>Reacts to your fighting style</span></div>
      </div>

      <div id="close-stack" class="stack-row">
        <span class="row-label">Tech Stack</span>
        <span class="stack-pill">Next.js 15</span>
        <span class="stack-pill">Phaser 4.3</span>
        <span class="stack-pill">Tailwind v4</span>
        <span class="stack-pill">Zustand</span>
        <span class="stack-pill">Docker</span>
        <span class="stack-pill">Google Cloud Run</span>
      </div>

      <div id="close-models" class="stack-row">
        <span class="row-label">Gemini 4 Models</span>
        <span class="model-pill">gemini-helium<small>NPC Chat &amp; Gossip</small></span>
        <span class="model-pill">gemini-4-neon<small>Gym Strategy &amp; Riddles</small></span>
        <span class="model-pill">gemini-transcribe-1<small>Voice Dictation</small></span>
      </div>

      <div id="close-links" class="links-row">
        <span class="link-box">GitHub: github.com/ameya-kawade/gemini-4-sprint-pokemon</span>
        <span class="link-box">Live: gemini-4-sprint-game-818634335905.asia-south1.run.app</span>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#close-card", { opacity: 0, y: 28, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" }, 0.15);
    tl.fromTo("#close-impact", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 1.1);
    tl.fromTo("#close-stack", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 3.8);
    tl.fromTo("#close-models", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 5.0);
    tl.fromTo("#close-links", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 6.2);
    tl.to("#close-card", { y: -8, duration: ${Math.max(4, duration - 1.5).toFixed(2)}, ease: "sine.inOut" }, 1.2);
    window.__timelines["scene_08"] = tl;
  </script>
</template>
`;
}

function buildCaptionsScene(words, totalDuration) {
  // Group words into 4-5 word readable captions; break on sentence end or pause >= 0.28s
  const groups = [];
  let cur = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = cur[cur.length - 1];
    const gap = prev ? w.start - prev.end : 0;
    const prevEndSentence = prev && /[.!?]$/.test(prev.text);
    if (cur.length >= 5 || (cur.length >= 2 && (prevEndSentence || gap >= 0.28))) {
      groups.push(cur);
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length) groups.push(cur);

  const divs = [];
  const tweens = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const start = Math.max(0.12, g[0].start);
    const nextStart = i + 1 < groups.length ? groups[i + 1][0].start : totalDuration - 0.15;
    const end = Math.min(totalDuration - 0.08, Math.max(g[g.length - 1].end + 0.08, Math.min(nextStart - 0.03, g[g.length - 1].end + 0.25)));
    const text = g.map((x) => x.text).join(" ");
    const gid = `cap-g-${i}`;
    divs.push(`    <div id="${gid}" class="cap-group" data-layout-allow-overlap="true"><span class="cap-pill">${escapeHtml(text)}</span></div>`);
    tweens.push(
      `tl.set("#${gid}", { visibility: "visible", opacity: 0 }, ${Math.max(0, start - 0.04).toFixed(3)});`,
      `tl.to("#${gid}", { opacity: 1, duration: 0.12, ease: "power2.out" }, ${start.toFixed(3)});`,
      `tl.to("#${gid}", { opacity: 0, duration: 0.12, ease: "power2.in" }, ${Math.max(start + 0.05, end - 0.12).toFixed(3)});`,
      `tl.set("#${gid}", { opacity: 0, visibility: "hidden" }, ${end.toFixed(3)});`
    );
  }

  return `<template>
  <style>
    #root {
      position: absolute;
      inset: 0;
      overflow: visible;
      pointer-events: none;
      font-family: "Inter", sans-serif;
    }
    .cap-group {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 42px;
      text-align: center;
      visibility: hidden;
      opacity: 0;
      padding: 0 180px;
    }
    .cap-pill {
      display: inline-block;
      background: rgba(26, 36, 31, 0.9);
      color: #faf7f0;
      border: 1.5px solid rgba(185, 173, 148, 0.65);
      border-radius: 12px;
      padding: 10px 24px;
      font-size: 32px;
      font-weight: 700;
      line-height: 1.25;
      letter-spacing: -0.01em;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    }
  </style>
  <div id="root" data-composition-id="captions" data-width="1920" data-height="1080">
${divs.join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${tweens.join("\n    ")}
    window.__timelines["captions"] = tl;
  </script>
</template>
`;
}

function main() {
  fs.mkdirSync(COMP_DIR, { recursive: true });
  const timing = JSON.parse(fs.readFileSync(TIMING_PATH, "utf8"));
  const transcript = JSON.parse(fs.readFileSync(TRANSCRIPT_PATH, "utf8"));
  const shotlist = JSON.parse(fs.readFileSync(SHOTLIST_PATH, "utf8"));
  const shotById = Object.fromEntries(shotlist.map((s) => [s.scene_id, s]));

  const SUBTITLES = {
    scene_01: "Six Characters · Living Town · Every Run Differs",
    scene_02: "16 Classic Species · League Pass & Team Advice",
    scene_03: "Voice Input · Natural Chat · Live Rule Checks",
    scene_04: "Kai vs. Milo · Evolving Trust · Sage Orin's Riddles",
    scene_05: "7 Rumor Paths · +40% Shop Prices · Plan A & Plan B",
    scene_06: "Reads Your Style · Mid-Battle Pivot · Verdant Badge",
  };

  const ZOOM_PLANS = {
    scene_01: [
      { t: 0.12, dur: 1.0, scale: 1.12, x: 0, y: -20 },
      { t: 0.45, dur: 1.0, scale: 1.08, x: -40, y: 10 },
      { t: 0.78, dur: 1.0, scale: 1.22, x: 110, y: 40 },
    ],
    scene_02: [
      { t: 0.15, dur: 0.9, scale: 1.24, x: 140, y: 60 },
      { t: 0.6, dur: 0.9, scale: 1.24, x: 140, y: -40 },
    ],
    scene_03: [
      { t: 0.18, dur: 0.9, scale: 1.22, x: 120, y: -60 },
      { t: 0.68, dur: 0.9, scale: 1.28, x: -240, y: 50 },
    ],
    scene_04: [
      { t: 0.18, dur: 0.9, scale: 1.2, x: 130, y: -40 },
      { t: 0.65, dur: 0.9, scale: 1.22, x: 130, y: -30 },
    ],
    scene_05: [
      { t: 0.12, dur: 0.9, scale: 1.2, x: 130, y: 40 },
      { t: 0.4, dur: 0.9, scale: 1.24, x: 130, y: 50 },
      { t: 0.72, dur: 0.9, scale: 1.28, x: -240, y: 30 },
    ],
    scene_06: [
      { t: 0.14, dur: 0.9, scale: 1.12, x: 0, y: 12 },
      { t: 0.45, dur: 0.9, scale: 1.16, x: 0, y: 15 },
      { t: 0.78, dur: 0.9, scale: 1.14, x: 50, y: 40 },
    ],
  };

  const sceneHosts = [];
  for (const s of timing.scenes) {
    const id = s.scene_id;
    const callout = shotById[id]?.callout_text || id;
    if (id === "scene_07") {
      fs.writeFileSync(path.join(COMP_DIR, `${id}.html`), buildArchitectureScene(s.duration_sec), "utf8");
    } else if (id === "scene_08") {
      fs.writeFileSync(path.join(COMP_DIR, `${id}.html`), buildClosingScene(s.duration_sec), "utf8");
    } else {
      fs.writeFileSync(
        path.join(COMP_DIR, `${id}.html`),
        buildFootageScene(id, s.duration_sec, callout, SUBTITLES[id] || "", ZOOM_PLANS[id] || []),
        "utf8"
      );
    }

    sceneHosts.push(
      `      <div id="${id}" class="clip" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${s.start_sec.toFixed(3)}" data-duration="${s.duration_sec.toFixed(3)}" data-track-index="0" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index: 10;"></div>`
    );
  }

  fs.writeFileSync(
    path.join(COMP_DIR, "captions.html"),
    buildCaptionsScene(transcript, timing.total_sec),
    "utf8"
  );

  const totalDur = timing.total_sec.toFixed(3);
  const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      ${COMMON_FONT_CSS}
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        margin: 0;
        width: 1920px;
        height: 1080px;
        overflow: hidden;
        background: #ece6d8;
      }
      #root {
        position: relative;
        width: 1920px;
        height: 1080px;
        overflow: hidden;
        background: #ece6d8;
      }
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="main"
      data-start="0"
      data-duration="${totalDur}"
      data-width="1920"
      data-height="1080"
    >
${sceneHosts.join("\n")}
      <div id="captions" class="clip" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${totalDur}" data-track-index="1" data-track-kind="captions" data-width="1920" data-height="1080" style="z-index: 50;"></div>
      <audio id="voiceover" class="clip" src="assets/voiceover.wav" data-start="0" data-duration="${totalDur}" data-track-index="2" data-volume="1"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`;

  fs.writeFileSync(path.join(HF_DIR, "index.html"), indexHtml, "utf8");
  console.log(`Built HyperFrames composition in ${HF_DIR} (total=${totalDur}s, ${timing.scenes.length} scenes + captions).`);
}

main();
