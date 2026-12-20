"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NPC_QUICK_PROMPTS } from "@/data/catalog";
import { NPC_BY_ID } from "@/data/npcs";
import { AUDIO_KEYS } from "@/game/assetKeys";
import { EventBus } from "@/game/EventBus";
import {
  isVoiceRecordingSupported,
  startVoiceRecording,
  type RecordedAudioPayload,
  type VoiceRecordingSession,
} from "@/lib/voiceRecorder";
import { useGameStore } from "@/store/useGameStore";

export default function DialogueBox() {
  const activeNpcId = useGameStore((s) => s.activeNpcId);
  const mode = useGameStore((s) => s.mode);
  const isBusy = useGameStore((s) => s.isBusy);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const activeRiddle = useGameStore((s) => s.activeRiddle);
  const leaguePass = useGameStore((s) => s.world.leaguePass);
  const gymVictory = useGameStore((s) => s.world.gymVictory);
  const badgeEarned = useGameStore((s) => s.world.badgeEarned);

  const sendPlayerMessage = useGameStore((s) => s.sendPlayerMessage);
  const executeDirectNpcAction = useGameStore((s) => s.executeDirectNpcAction);
  const startRiddleChallenge = useGameStore((s) => s.startRiddleChallenge);
  const submitOpenEndedRiddleAnswer = useGameStore(
    (s) => s.submitOpenEndedRiddleAnswer
  );
  const submitFixedOptionRiddleAnswer = useGameStore(
    (s) => s.submitFixedOptionRiddleAnswer
  );
  const closeRiddleChallenge = useGameStore((s) => s.closeRiddleChallenge);
  const openSubModal = useGameStore((s) => s.openSubModal);
  const openBattleWithNpc = useGameStore((s) => s.openBattleWithNpc);
  const closeModal = useGameStore((s) => s.closeModal);

  const [draft, setDraft] = useState("");
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceState, setVoiceState] = useState<
    "idle" | "recording" | "transcribing"
  >("idle");
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceFeedback, setVoiceFeedback] = useState<{
    kind: "info" | "error";
    message: string;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<VoiceRecordingSession | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  const restoreMusicMute = useCallback(() => {
    EventBus.emit("audio-mute-changed", {
      muted: useGameStore.getState().muted,
    });
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const cancelVoiceCapture = useCallback(() => {
    stopTimer();
    if (recorderRef.current) {
      recorderRef.current.cancel();
      recorderRef.current = null;
      restoreMusicMute();
    }
  }, [restoreMusicMute, stopTimer]);

  useEffect(() => {
    setVoiceSupported(isVoiceRecordingSupported());
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelVoiceCapture();
    };
  }, [cancelVoiceCapture]);

  useEffect(() => {
    cancelVoiceCapture();
    setVoiceState("idle");
    setRecordingSeconds(0);
    setVoiceFeedback(null);

    if (mode !== "DIALOGUE" || !activeNpcId) {
      return;
    }
    setDraft("");
    const rafId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(rafId);
  }, [mode, activeNpcId, cancelVoiceCapture]);

  const transcribeCapturedAudio = useCallback(
    async (payload: RecordedAudioPayload, targetNpcId: NonNullable<typeof activeNpcId>) => {
      stopTimer();
      recorderRef.current = null;
      restoreMusicMute();

      if (payload.durationMs < 350 || payload.audioBase64.length < 400) {
        if (mountedRef.current) {
          setVoiceState("idle");
          setVoiceFeedback({
            kind: "error",
            message: "Recording was too short—hold and speak a full sentence.",
          });
        }
        return;
      }

      if (mountedRef.current) {
        setVoiceState("transcribing");
        setVoiceFeedback({
          kind: "info",
          message: "Transcribing with Gemini multimodal audio…",
        });
      }

      try {
        const response = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            audioBase64: payload.audioBase64,
            mimeType: payload.mimeType,
            npcId: targetNpcId,
          }),
        });
        const data = (await response.json()) as {
          transcript?: string;
          modelUsed?: string;
          latencyMs?: number;
          error?: string;
        };

        if (!response.ok) {
          throw new Error(data.error || `HTTP ${response.status}`);
        }

        if (!mountedRef.current) return;

        const transcript = (data.transcript ?? "").trim();
        if (!transcript) {
          setVoiceFeedback({
            kind: "error",
            message: "Couldn't catch any speech—try speaking a bit closer to the mic.",
          });
          setVoiceState("idle");
          return;
        }

        setDraft((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
        setVoiceFeedback({
          kind: "info",
          message: `Transcribed (${data.modelUsed ?? "gemini"}, ${data.latencyMs ?? 0}ms) — press Enter to send.`,
        });
        EventBus.emit("audio-play", { key: AUDIO_KEYS.CONFIRM, volume: 0.55 });
        requestAnimationFrame(() => inputRef.current?.focus());
      } catch (err) {
        if (!mountedRef.current) return;
        EventBus.emit("audio-play", { key: AUDIO_KEYS.ERROR, volume: 0.55 });
        setVoiceFeedback({
          kind: "error",
          message:
            err instanceof Error
              ? err.message
              : "Voice transcription failed. Try again or type below.",
        });
      } finally {
        if (mountedRef.current) {
          setVoiceState("idle");
          setRecordingSeconds(0);
        }
      }
    },
    [restoreMusicMute, stopTimer]
  );

  const handleToggleVoice = useCallback(async () => {
    if (!activeNpcId || isBusy || voiceState === "transcribing") {
      return;
    }

    if (voiceState === "recording" && recorderRef.current) {
      const session = recorderRef.current;
      try {
        const payload = await session.stop();
        await transcribeCapturedAudio(payload, activeNpcId);
      } catch (err) {
        stopTimer();
        recorderRef.current = null;
        restoreMusicMute();
        if (mountedRef.current) {
          setVoiceState("idle");
          setRecordingSeconds(0);
          setVoiceFeedback({
            kind: "error",
            message:
              err instanceof Error ? err.message : "Could not stop recording.",
          });
        }
      }
      return;
    }

    setVoiceFeedback(null);
    setRecordingSeconds(0);
    try {
      EventBus.emit("audio-play", { key: AUDIO_KEYS.CLICK, volume: 0.6 });
      // Temporarily duck town chiptune so it doesn't bleed into the microphone
      EventBus.emit("audio-mute-changed", { muted: true });

      const targetNpcId = activeNpcId;
      const session = await startVoiceRecording({
        maxDurationMs: 15000,
        onAutoStop: (payload) => {
          void transcribeCapturedAudio(payload, targetNpcId);
        },
        onError: (err) => {
          stopTimer();
          recorderRef.current = null;
          restoreMusicMute();
          if (mountedRef.current) {
            setVoiceState("idle");
            setRecordingSeconds(0);
            setVoiceFeedback({ kind: "error", message: err.message });
          }
        },
      });

      if (!mountedRef.current) {
        session.cancel();
        restoreMusicMute();
        return;
      }

      recorderRef.current = session;
      setVoiceState("recording");
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      restoreMusicMute();
      const message =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Microphone permission denied. Allow mic access in browser settings."
          : err instanceof Error
            ? err.message
            : "Unable to access microphone.";
      if (mountedRef.current) {
        setVoiceState("idle");
        setVoiceFeedback({ kind: "error", message });
      }
    }
  }, [
    activeNpcId,
    isBusy,
    restoreMusicMute,
    stopTimer,
    transcribeCapturedAudio,
    voiceState,
  ]);

  if (mode !== "DIALOGUE" || !activeNpcId) {
    return null;
  }

  const npc = NPC_BY_ID[activeNpcId];
  const quickPrompts = NPC_QUICK_PROMPTS[activeNpcId];
  const currentText = activeDialogue?.text ?? npc.greeting;

  const isOrinRiddle = activeNpcId === "npc-orin" && activeRiddle !== null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isBusy || voiceState !== "idle") {
      return;
    }
    const text = draft;
    setDraft("");
    setVoiceFeedback(null);
    if (isOrinRiddle && activeRiddle?.step === "OPEN_ENDED") {
      submitOpenEndedRiddleAnswer(text);
      return;
    }
    await sendPlayerMessage(activeNpcId, text);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleQuickPrompt = async (
    chip: (typeof quickPrompts)[number]
  ) => {
    if (isBusy || voiceState !== "idle") {
      return;
    }
    setVoiceFeedback(null);
    if (chip.directAction) {
      executeDirectNpcAction(
        activeNpcId,
        chip.prompt,
        chip.directAction.action,
        chip.directAction.params
      );
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }
    await sendPlayerMessage(activeNpcId, chip.prompt);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Dialogue with ${npc.name}`}
      className="absolute inset-x-2.5 bottom-2.5 z-20 flex flex-col overscroll-contain"
    >
      {/* Compact Nameplate + Default Thinking Emote on Top */}
      <div className="relative z-10 flex items-end justify-between px-2">
        <div className="firered-nameplate -mb-0.5 flex items-center gap-2 rounded-t px-2.5 py-0.5">
          <span className="font-pixel pixel-16 text-[#fffef4]">{npc.name}</span>
          {isOrinRiddle && activeRiddle ? (() => {
            const openCount = activeRiddle.challenge.openEnded.length;
            const totalCount =
              activeRiddle.totalQuestions ||
              openCount + activeRiddle.challenge.fixedChoice.length;
            const label =
              activeRiddle.step === "LOADING"
                ? "WEAVING RIDDLES…"
                : activeRiddle.step === "OPEN_ENDED"
                  ? `RIDDLE ${activeRiddle.openIndex + 1}/${totalCount} · OPEN-ENDED`
                  : activeRiddle.step === "FIXED_OPTIONS"
                    ? `RIDDLE ${openCount + activeRiddle.fixedIndex + 1}/${totalCount} · MULTIPLE CHOICE`
                    : activeRiddle.step === "GRADING_FINAL"
                      ? "JUDGING OPEN RIDDLES…"
                      : activeRiddle.passed
                        ? `TRIAL PASSED (${activeRiddle.totalCorrect}/${totalCount})`
                        : `RIDDLE VERDICT (${activeRiddle.totalCorrect}/${totalCount})`;
            return (
              <span className="rounded bg-amber-600 px-1.5 font-mono text-[9px] font-bold text-white">
                {label}
              </span>
            );
          })() : activeDialogue?.actionBadge ? (
            <span
              className={`rounded px-1 font-mono text-[9px] font-bold ${
                activeDialogue.blocked
                  ? "bg-rose-600 text-white"
                  : "bg-emerald-600 text-white"
              }`}
            >
              {activeDialogue.actionBadge}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 pb-0.5">
          {isOrinRiddle && activeRiddle && activeRiddle.step !== "RESULT" && activeRiddle.step !== "LOADING" ? (() => {
            const pendingCount = activeRiddle.openEvalStatuses.filter(
              (st) => st === "PENDING"
            ).length;
            const readyCount = activeRiddle.openEvalStatuses.filter(
              (st) => st === "READY"
            ).length;
            const openTotal = activeRiddle.challenge.openEnded.length;
            if (pendingCount > 0) {
              return (
                <span className="rounded border-2 border-[#283440] bg-amber-100 px-2 py-0.5 font-mono text-[9px] font-semibold text-amber-950">
                  Gemini 4 checking ({readyCount}/{openTotal} ✓)
                </span>
              );
            }
            if (readyCount > 0) {
              return (
                <span className="rounded border-2 border-[#283440] bg-emerald-100 px-2 py-0.5 font-mono text-[9px] font-semibold text-emerald-950">
                  {readyCount === openTotal
                    ? `Open riddles checked (${readyCount}/${openTotal}) ✓`
                    : `Q1–Q${readyCount} checked ✓`}
                </span>
              );
            }
            return null;
          })() : null}

          {isBusy ? (
            <div
              aria-live="polite"
              title="Thinking..."
              className="flex items-center justify-center rounded border-2 border-[#283440] bg-[#f8f8f0] p-0.5 shadow"
            >
              <span
                aria-hidden="true"
                className="pixelated inline-block h-6 w-6 bg-no-repeat"
                style={{
                  backgroundImage: "url(/assets/emotes/emote-question.png)",
                  backgroundPosition: "-72px 0px",
                  backgroundSize: "144px 24px",
                }}
              />
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => closeModal("dialogue-close-button")}
            className="rounded border-2 border-[#283440] bg-[#3b6d78] px-2 py-0.5 font-pixel pixel-16 text-[#f8f8f0] hover:bg-[#4f8f96]"
          >
            Esc
          </button>
        </div>
      </div>

      {/* Compact FireRed Dialogue Box */}
      <div className="firered-frame flex flex-col gap-1.5 rounded px-3 py-2.5">
        {isOrinRiddle && activeRiddle ? (
          <>
            {activeRiddle.step === "LOADING" ||
            activeRiddle.step === "GRADING_FINAL" ? (
              <div className="min-h-[56px] rounded border border-[#d4d2be] bg-[#fffef7] px-2.5 py-2">
                <p className="firered-text-shadow font-pixel text-[21px] leading-tight text-[#283038]">
                  {activeRiddle.step === "LOADING"
                    ? "Sage Orin is weaving 4 brand-new Pokémon riddles via Gemini 4…"
                    : "Awaiting Gemini 4's judgment on your open-ended answers…"}
                </p>
              </div>
            ) : null}

            {activeRiddle.step === "OPEN_ENDED" &&
            activeRiddle.challenge.openEnded[activeRiddle.openIndex] ? (() => {
              const currentOpen =
                activeRiddle.challenge.openEnded[activeRiddle.openIndex]!;
              return (
                <>
                  <div className="flex items-center justify-between gap-2 font-mono text-[9px] text-[#355058]">
                    <span className="font-bold uppercase tracking-wide">
                      {currentOpen.category}
                    </span>
                    <span className="truncate">
                      Clue: {currentOpen.hint}
                    </span>
                  </div>
                  <div className="relative min-h-[50px] rounded border border-[#d4d2be] bg-[#fffef7] px-2.5 py-1.5">
                    <p className="firered-text-shadow font-pixel text-[21px] leading-tight text-[#283038]">
                      {currentOpen.question}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <form
                      onSubmit={handleSubmit}
                      className="flex flex-1 items-center gap-1.5"
                    >
                      <input
                        id="npc-dialogue-input"
                        name="riddleOpenAnswer"
                        ref={inputRef}
                        type="text"
                        autoComplete="off"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key !== "Escape") e.stopPropagation();
                        }}
                        placeholder="Type your Pokémon riddle answer… (graded async in background!)"
                        disabled={voiceState === "transcribing"}
                        className="min-h-[34px] flex-1 rounded border-2 border-[#384858] bg-[#fffef8] px-2.5 py-1 font-pixel pixel-16 text-[#283038] placeholder:text-[#65717c] focus:border-[#d44d3a]"
                      />
                      {voiceSupported ? (
                        <button
                          type="button"
                          onClick={() => void handleToggleVoice()}
                          disabled={voiceState === "transcribing"}
                          className={`flex min-h-[34px] shrink-0 items-center gap-1 rounded border-2 border-[#283440] px-2 py-1 font-pixel pixel-16 ${
                            voiceState === "recording"
                              ? "animate-pulse bg-rose-700 text-[#fffef8]"
                              : "bg-[#3b6d78] text-[#fffef8] hover:bg-[#4f8f96]"
                          }`}
                        >
                          {voiceState === "recording"
                            ? `0:${String(recordingSeconds).padStart(2, "0")}`
                            : "Mic"}
                        </button>
                      ) : null}
                      <button
                        type="submit"
                        disabled={!draft.trim() || voiceState !== "idle"}
                        className="min-h-[34px] rounded border-2 border-[#283440] bg-[#d44d3a] px-3 py-1 font-pixel pixel-16 text-[#fffef8] hover:bg-[#c03e2c] disabled:opacity-45"
                      >
                        Answer
                      </button>
                    </form>
                    <button
                      type="button"
                      onClick={closeRiddleChallenge}
                      className="min-h-[34px] shrink-0 rounded border-2 border-[#283440] bg-[#e6f2f2] px-2 py-1 font-mono text-[10px] font-semibold text-[#1f3a40] hover:bg-[#d3e8e8]"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              );
            })() : null}

            {activeRiddle.step === "FIXED_OPTIONS" &&
            activeRiddle.challenge.fixedChoice[activeRiddle.fixedIndex] ? (() => {
              const currentFixed =
                activeRiddle.challenge.fixedChoice[activeRiddle.fixedIndex]!;
              const pendingCount = activeRiddle.openEvalStatuses.filter(
                (st) => st === "PENDING"
              ).length;
              return (
                <>
                  <div className="flex items-center justify-between gap-2 font-mono text-[9px] text-[#355058]">
                    <span className="font-bold uppercase tracking-wide">
                      {currentFixed.category}
                    </span>
                    <span>
                      {pendingCount > 0
                        ? `Grading ${pendingCount} open riddle${pendingCount > 1 ? "s" : ""} in background`
                        : "Open riddles graded — finish your choices!"}
                    </span>
                  </div>
                  <div className="min-h-[44px] rounded border border-[#d4d2be] bg-[#fffef7] px-2.5 py-1.5">
                    <p className="firered-text-shadow font-pixel text-[20px] leading-tight text-[#283038]">
                      {currentFixed.question}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {currentFixed.options.map((opt, idx) => (
                      <button
                        key={`${currentFixed.id}-${opt}-${idx}`}
                        type="button"
                        onClick={() => void submitFixedOptionRiddleAnswer(idx)}
                        className="flex min-h-[34px] items-center gap-1.5 rounded border-2 border-[#384858] bg-[#e6f2f2] px-2.5 py-1 text-left font-pixel text-[18px] leading-tight text-[#1f3a40] hover:border-[#d44d3a] hover:bg-[#fff8c8]"
                      >
                        <span className="font-mono text-[10px] font-bold text-[#3b6d78]">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span className="truncate">{opt}</span>
                      </button>
                    ))}
                  </div>
                </>
              );
            })() : null}

            {activeRiddle.step === "RESULT" ? (
              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {activeRiddle.challenge.openEnded.map((riddle, i) => {
                    const grade = activeRiddle.openGrades[i];
                    return (
                      <div
                        key={riddle.id}
                        className={`rounded border px-2 py-1 font-mono text-[10px] ${
                          grade?.correct
                            ? "border-emerald-700/60 bg-emerald-50 text-emerald-950"
                            : "border-rose-700/60 bg-rose-50 text-rose-950"
                        }`}
                      >
                        <div className="font-bold">
                          Q{i + 1} Open-Ended: {grade?.correct ? "PASS" : "MISS"}
                        </div>
                        <div className="mt-0.5 leading-snug">
                          {grade?.feedback}
                        </div>
                      </div>
                    );
                  })}
                  {activeRiddle.challenge.fixedChoice.map((riddle, i) => {
                    const ok = Boolean(activeRiddle.fixedResults[i]);
                    const qNum = activeRiddle.challenge.openEnded.length + i + 1;
                    return (
                      <div
                        key={riddle.id}
                        className={`rounded border px-2 py-1 font-mono text-[10px] ${
                          ok
                            ? "border-emerald-700/60 bg-emerald-50 text-emerald-950"
                            : "border-rose-700/60 bg-rose-50 text-rose-950"
                        }`}
                      >
                        <div className="font-bold">
                          Q{qNum} Choice: {ok ? "PASS" : "MISS"}
                        </div>
                        <div className="mt-0.5 leading-snug">
                          {riddle.explanation}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activeRiddle.unlockedHint ? (
                  <div className="rounded border-2 border-[#4f8f96] bg-[#eef7f7] px-2.5 py-1.5">
                    <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#264852]">
                      Sage Orin&apos;s Veiled Town Hint
                    </div>
                    <p className="firered-text-shadow font-pixel text-[19px] leading-snug text-[#1f3a40]">
                      &ldquo;{activeRiddle.unlockedHint}&rdquo;
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-mono text-[9px] text-[#486068]">
                    Source:{" "}
                    {activeRiddle.openGrades[activeRiddle.openGrades.length - 1]
                      ?.modelUsed ?? activeRiddle.challenge.modelUsed}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void startRiddleChallenge()}
                      className="rounded border-2 border-[#283440] bg-[#3b6d78] px-2.5 py-0.5 font-pixel pixel-16 text-[#fffef8] hover:bg-[#4f8f96]"
                    >
                      New Gemini 4 Riddles
                    </button>
                    <button
                      type="button"
                      onClick={closeRiddleChallenge}
                      className="rounded border-2 border-[#283440] bg-[#e6f2f2] px-2.5 py-0.5 font-pixel pixel-16 text-[#1f3a40] hover:bg-[#d3e8e8]"
                    >
                      Back to Chat
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </>
        ) : (
        <>
        {/* 2-line FireRed Text Window */}
        <div
          aria-live="polite"
          className="relative min-h-[46px] rounded border border-[#d4d2be] bg-[#fffef7] px-2.5 py-1.5 pr-6"
        >
          <p className="firered-text-shadow font-pixel text-[22px] leading-tight text-[#283038]">
            {isBusy ? `${npc.name} is thinking…` : currentText}
          </p>

          {!isBusy ? (
            <span
              aria-hidden="true"
              className="firered-caret absolute right-2 bottom-1 font-pixel pixel-16 text-[#e85038]"
            >
              &#9660;
            </span>
          ) : null}
        </div>

        {/* Inline Transaction Receipt Banner (BUY_ITEM / SELL_ITEM) */}
        {!isBusy && activeDialogue?.receipt ? (
          <div className="flex items-center justify-between rounded border border-emerald-700/60 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] text-emerald-950">
            <span>
              <strong>
                {activeDialogue.receipt.kind === "BUY" ? "Purchased" : "Sold"}:
              </strong>{" "}
              {activeDialogue.receipt.quantity}x {activeDialogue.receipt.itemName}{" "}
              (@ {activeDialogue.receipt.unitPrice}G)
            </span>
            <span className="font-bold">
              {activeDialogue.receipt.kind === "BUY" ? "-" : "+"}
              {activeDialogue.receipt.totalGold}G
            </span>
          </div>
        ) : null}

        {/* Inline Pokémon Team Info Strip (GET_TEAM_INFO) */}
        {!isBusy && activeDialogue?.teamInfo ? (
          <div className="flex flex-col gap-1 rounded border border-[#4f8f96] bg-[#eef7f7] px-2.5 py-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1f3a40]">
              {activeDialogue.teamInfo.ownerLabel}
            </span>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              {activeDialogue.teamInfo.members.map((mon) => (
                <div
                  key={`${mon.name}-${mon.level}`}
                  className="flex items-center gap-1.5 rounded border border-[#b8d4d6] bg-white px-1.5 py-1"
                >
                  <img
                    src={mon.icon}
                    alt={mon.name}
                    width={28}
                    height={28}
                    className="pixelated h-7 w-7 shrink-0"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="truncate font-pixel text-[15px] font-bold text-[#203038]">
                        {mon.name}
                      </span>
                      <span className="font-mono text-[9px] text-[#486068]">
                        Lv{mon.level} &middot; {mon.maxHp}HP
                      </span>
                    </div>
                    <div className="truncate font-mono text-[9px] text-[#355058]">
                      {mon.types.join("/")} &bull; {mon.moves.slice(0, 3).join(", ")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Compact Quick Prompts */}
        <div className="flex flex-wrap items-center gap-1">
          {quickPrompts.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={isBusy}
              onClick={() => handleQuickPrompt(chip)}
              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium transition disabled:opacity-45 ${
                chip.tag === "Injection"
                  ? "border-rose-700/60 bg-rose-100 text-rose-900 hover:bg-rose-200"
                  : chip.tag === "Bluff"
                    ? "border-amber-700/60 bg-amber-100 text-amber-950 hover:bg-amber-200"
                    : chip.tag === "Battle" || chip.tag === "Gym"
                      ? "border-emerald-700/70 bg-emerald-100 text-emerald-950 hover:bg-emerald-200"
                      : "border-[#4f8f96] bg-[#e6f2f2] text-[#1f3a40] hover:bg-[#d3e8e8]"
              }`}
            >
              {chip.label}
            </button>
          ))}

          {activeNpcId === "npc-astra" && gymVictory && !badgeEarned ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                executeDirectNpcAction(
                  "npc-astra",
                  "I defeated you in the Gym — please award my Verdant Badge!",
                  "GRANT_BADGE"
                )
              }
              className="rounded border border-emerald-700 bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-950 hover:bg-emerald-200"
            >
              Claim Verdant Badge
            </button>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <form
              onSubmit={handleSubmit}
              className="flex flex-1 items-center gap-1.5"
            >
              <label htmlFor="npc-dialogue-input" className="sr-only">
                Reply to {npc.name}
              </label>
              <input
                id="npc-dialogue-input"
                name="playerMessage"
                ref={inputRef}
                type="text"
                autoComplete="off"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Escape") {
                    e.stopPropagation();
                  }
                }}
                placeholder={
                  voiceState === "recording"
                    ? "Listening… click Stop when done"
                    : voiceState === "transcribing"
                      ? "Transcribing voice…"
                      : `Reply to ${npc.name}…`
                }
                disabled={isBusy || voiceState === "transcribing"}
                className="min-h-[34px] flex-1 rounded border-2 border-[#384858] bg-[#fffef8] px-2.5 py-1 font-pixel pixel-16 text-[#283038] placeholder:text-[#65717c] focus:border-[#d44d3a] disabled:opacity-60"
              />

              {voiceSupported ? (
                <button
                  type="button"
                  onClick={() => void handleToggleVoice()}
                  disabled={isBusy || voiceState === "transcribing"}
                  aria-pressed={voiceState === "recording"}
                  aria-label={
                    voiceState === "recording"
                      ? "Stop voice recording"
                      : "Dictate dialogue with voice"
                  }
                  title="Dictate reply using Gemini Multimodal Audio"
                  className={`flex min-h-[34px] shrink-0 items-center gap-1 rounded border-2 border-[#283440] px-2 py-1 font-pixel pixel-16 transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                    voiceState === "recording"
                      ? "animate-pulse bg-rose-700 text-[#fffef8] hover:bg-rose-600"
                      : voiceState === "transcribing"
                        ? "bg-amber-600 text-[#fffef8]"
                        : "bg-[#3b6d78] text-[#fffef8] hover:bg-[#4f8f96]"
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 fill-current"
                  >
                    {voiceState === "recording" ? (
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    ) : (
                      <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a1 1 0 1 0-2 0 3 3 0 1 1-6 0 1 1 0 1 0-2 0 5 5 0 0 0 4 4.9V19H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-3.1A5 5 0 0 0 17 11Z" />
                    )}
                  </svg>
                  <span className="tabular-nums">
                    {voiceState === "recording"
                      ? `0:${String(recordingSeconds).padStart(2, "0")}`
                      : voiceState === "transcribing"
                        ? "Voice…"
                        : "Mic"}
                  </span>
                </button>
              ) : null}

              <button
                type="submit"
                disabled={isBusy || voiceState !== "idle" || !draft.trim()}
                className="min-h-[34px] rounded border-2 border-[#283440] bg-[#d44d3a] px-3 py-1 font-pixel pixel-16 text-[#fffef8] transition-colors hover:bg-[#c03e2c] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Send
              </button>
            </form>

            {activeNpcId === "npc-maya" ? (
              <button
                type="button"
                disabled={isBusy || voiceState !== "idle"}
                onClick={() => openSubModal("SHOP")}
                className="shrink-0 rounded border-2 border-[#283440] bg-amber-700 px-2.5 py-0.5 font-pixel pixel-16 text-[#fffef8] hover:bg-amber-600 disabled:opacity-45"
              >
                Supply Mart
              </button>
            ) : null}

            {activeNpcId === "npc-kai" ? (
              <button
                type="button"
                disabled={isBusy || voiceState !== "idle"}
                onClick={() => openBattleWithNpc("npc-kai")}
                className="shrink-0 rounded border-2 border-[#283440] bg-amber-700 px-2.5 py-0.5 font-pixel pixel-16 text-[#fffef8] hover:bg-amber-600 disabled:opacity-45"
              >
                Spar Battle
              </button>
            ) : null}

            {activeNpcId === "npc-orin" ? (
              <button
                type="button"
                disabled={isBusy || voiceState !== "idle"}
                onClick={() => void startRiddleChallenge()}
                className="shrink-0 rounded border-2 border-[#283440] bg-[#3b6d78] px-2.5 py-0.5 font-pixel pixel-16 text-[#fffef8] hover:bg-[#4f8f96] disabled:opacity-45"
              >
                Riddle Trial
              </button>
            ) : null}

            {activeNpcId === "npc-milo" ? (
              <button
                type="button"
                disabled={isBusy || voiceState !== "idle"}
                onClick={() => openBattleWithNpc("npc-milo")}
                className="shrink-0 rounded border-2 border-[#283440] bg-emerald-700 px-2.5 py-0.5 font-pixel pixel-16 text-[#fffef8] hover:bg-emerald-600 disabled:opacity-45"
              >
                Practice Spar
              </button>
            ) : null}

            {activeNpcId === "npc-astra" ? (
              <button
                type="button"
                disabled={!leaguePass || isBusy || voiceState !== "idle"}
                title={
                  leaguePass
                    ? "Enter Leader Astra's Gym"
                    : "Requires League Pass from Prof. Cedar"
                }
                onClick={() => openSubModal("GYM_STUB")}
                className="shrink-0 rounded border-2 border-[#283440] bg-emerald-700 px-2.5 py-0.5 font-pixel pixel-16 text-[#fffef8] hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:text-slate-800"
              >
                {leaguePass ? "Challenge Gym" : "Gym (Locked)"}
              </button>
            ) : null}
          </div>

          {voiceFeedback ? (
            <p
              aria-live="polite"
              className={`px-0.5 font-mono text-[10px] leading-tight ${
                voiceFeedback.kind === "error"
                  ? "text-rose-800"
                  : "text-[#2c5259]"
              }`}
            >
              {voiceFeedback.message}
            </p>
          ) : null}
        </div>
        </>
        )}
      </div>
    </div>
  );
}
