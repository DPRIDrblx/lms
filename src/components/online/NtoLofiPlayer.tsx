"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Music, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

interface NtoLofiPlayerProps {
  shouldPlay: boolean;
  label?: string;
  defaultMuted?: boolean;
}

// 4-bar relaxing Lo-Fi Jazz progression at ~72 BPM (1 beat = 0.833s, 2 beats/step = ~1.667s)
// Cmaj9 -> Am9 -> Dm9 -> G13
const CHORD_PROGRESSION = [
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88, 587.33] }, // Cmaj9
  { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0, 493.88] },  // Am9
  { bass: 146.83, notes: [293.66, 349.23, 440.0, 523.25, 659.25] }, // Dm9
  { bass: 98.0, notes: [246.94, 329.63, 349.23, 440.0, 587.33] },   // G13
];

const MELODY_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77];

export function NtoLofiPlayer({
  shouldPlay,
  label = "Chill Lo-Fi",
  defaultMuted = false,
}: NtoLofiPlayerProps) {
  const [isMuted, setIsMuted] = useState(defaultMuted);
  const [volume, setVolume] = useState(0.32);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const schedulerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stepRef = useRef<number>(0);
  const vinylSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const volumeRef = useRef(volume);
  const shouldPlayRef = useRef(shouldPlay);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    volumeRef.current = volume;
    if (masterGainRef.current && ctxRef.current && shouldPlay && !isMuted) {
      const now = ctxRef.current.currentTime;
      masterGainRef.current.gain.setTargetAtTime(volume, now, 0.12);
    }
  }, [volume, shouldPlay, isMuted]);

  useEffect(() => {
    shouldPlayRef.current = shouldPlay;
  }, [shouldPlay]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const stopScheduler = useCallback(() => {
    if (schedulerRef.current) {
      clearInterval(schedulerRef.current);
      schedulerRef.current = null;
    }
  }, []);

  const ensureAudioGraph = useCallback(() => {
    if (ctxRef.current) return ctxRef.current;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Warm Lo-Fi lowpass filter
    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = "lowpass";
    warmFilter.frequency.setValueAtTime(1200, ctx.currentTime);
    warmFilter.Q.setValueAtTime(0.7, ctx.currentTime);

    // Subtle stereo/echo delay loop
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.36, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.setValueAtTime(1400, ctx.currentTime);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.24, ctx.currentTime);

    warmFilter.connect(masterGain);
    warmFilter.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(masterGain);

    masterGain.connect(ctx.destination);

    // Ultra-soft vinyl warmth noise buffer
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 0.6;
    }
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(750, ctx.currentTime);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.006, ctx.currentTime);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);
    noiseSource.start();

    // Store warmFilter node on context object for voice routing
    (ctx as unknown as { _warmInput: BiquadFilterNode })._warmInput = warmFilter;

    ctxRef.current = ctx;
    masterGainRef.current = masterGain;
    vinylSourceRef.current = noiseSource;

    return ctx;
  }, []);

  const triggerStep = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx || ctx.state !== "running") return;
    const warmInput = (ctx as unknown as { _warmInput?: BiquadFilterNode })._warmInput;
    if (!warmInput) return;

    const step = stepRef.current;
    const chordIndex = Math.floor(step / 2) % CHORD_PROGRESSION.length;
    const isChordDownbeat = step % 2 === 0;
    const chord = CHORD_PROGRESSION[chordIndex];
    const now = ctx.currentTime;

    if (isChordDownbeat) {
      // Soft Rhodes-like warm chord voices
      chord.notes.forEach((freq, idx) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const voiceGain = ctx.createGain();

        osc1.type = "triangle";
        osc2.type = "sine";
        const detune = (Math.random() - 0.5) * 8;
        osc1.frequency.setValueAtTime(freq, now);
        osc1.detune.setValueAtTime(detune, now);
        osc2.frequency.setValueAtTime(freq, now);
        osc2.detune.setValueAtTime(-detune, now);

        const startOffset = now + idx * 0.025;
        voiceGain.gain.setValueAtTime(0.0001, startOffset);
        voiceGain.gain.linearRampToValueAtTime(0.065, startOffset + 0.08);
        voiceGain.gain.exponentialRampToValueAtTime(0.0008, startOffset + 3.1);

        osc1.connect(voiceGain);
        osc2.connect(voiceGain);
        voiceGain.connect(warmInput);

        osc1.start(startOffset);
        osc2.start(startOffset);
        osc1.stop(startOffset + 3.2);
        osc2.stop(startOffset + 3.2);
      });

      // Soft low-passed sub-bass
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = "sine";
      bassOsc.frequency.setValueAtTime(chord.bass, now);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.linearRampToValueAtTime(0.14, now + 0.08);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 3.0);

      bassOsc.connect(bassGain);
      bassGain.connect(warmInput);
      bassOsc.start(now);
      bassOsc.stop(now + 3.1);
    }

    // Sparse gentle pentatonic Rhodes melody accent (~55% chance per step)
    if (Math.random() < 0.55) {
      const noteFreq = MELODY_NOTES[Math.floor(Math.random() * MELODY_NOTES.length)];
      const melOsc = ctx.createOscillator();
      const melGain = ctx.createGain();
      const offset = now + (isChordDownbeat ? 0.55 : 0.15);

      melOsc.type = "sine";
      melOsc.frequency.setValueAtTime(noteFreq, offset);
      melGain.gain.setValueAtTime(0.0001, offset);
      melGain.gain.linearRampToValueAtTime(0.05, offset + 0.04);
      melGain.gain.exponentialRampToValueAtTime(0.0006, offset + 1.5);

      melOsc.connect(melGain);
      melGain.connect(warmInput);
      melOsc.start(offset);
      melOsc.stop(offset + 1.6);
    }

    stepRef.current = (step + 1) % (CHORD_PROGRESSION.length * 2);
  }, []);

  const startPlayback = useCallback(async () => {
    const ctx = ensureAudioGraph();
    if (!ctx || !masterGainRef.current) return;

    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // Blocked by autoplay policy
      }
    }

    if ((ctx.state as string) !== "running") {
      setAutoplayBlocked(true);
      setIsPlaying(false);
      return;
    }

    setAutoplayBlocked(false);
    setIsPlaying(true);

    // Smooth fade-in
    const now = ctx.currentTime;
    masterGainRef.current.gain.cancelScheduledValues(now);
    masterGainRef.current.gain.setValueAtTime(
      Math.max(0.0001, masterGainRef.current.gain.value),
      now
    );
    masterGainRef.current.gain.linearRampToValueAtTime(volumeRef.current, now + 1.0);

    if (!schedulerRef.current) {
      triggerStep();
      schedulerRef.current = setInterval(triggerStep, 1667);
    }
  }, [ensureAudioGraph, triggerStep]);

  const stopPlayback = useCallback(() => {
    stopScheduler();
    setIsPlaying(false);
    const ctx = ctxRef.current;
    const masterGain = masterGainRef.current;
    if (!ctx || !masterGain) return;

    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.7);

    setTimeout(() => {
      if ((!shouldPlayRef.current || isMutedRef.current) && ctxRef.current?.state === "running") {
        ctxRef.current.suspend().catch(() => {});
      }
    }, 750);
  }, [stopScheduler]);

  useEffect(() => {
    if (shouldPlay && !isMuted) {
      startPlayback();
    } else {
      stopPlayback();
    }
  }, [shouldPlay, isMuted, startPlayback, stopPlayback]);

  // One-time interaction listener when browser blocks autoplay
  useEffect(() => {
    if (!shouldPlay || isMuted || !autoplayBlocked) return;

    const handleUserGesture = () => {
      startPlayback();
    };

    window.addEventListener("pointerdown", handleUserGesture, { once: true });
    window.addEventListener("keydown", handleUserGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", handleUserGesture);
      window.removeEventListener("keydown", handleUserGesture);
    };
  }, [shouldPlay, isMuted, autoplayBlocked, startPlayback]);

  // Full cleanup on unmount
  useEffect(() => {
    return () => {
      stopScheduler();
      if (vinylSourceRef.current) {
        try {
          vinylSourceRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, [stopScheduler]);

  if (!shouldPlay) return null;

  if (autoplayBlocked && !isMuted) {
    return (
      <button
        type="button"
        onClick={startPlayback}
        className="absolute top-3 left-3 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full bg-amber-500/95 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-xl backdrop-blur-md transition-all animate-pulse"
      >
        <Music className="w-3.5 h-3.5" />
        <span>Klik untuk Putar Lo-Fi</span>
      </button>
    );
  }

  return (
    <div className="group absolute top-3 left-3 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1B1D22]/85 hover:bg-[#1B1D22]/95 border border-white/15 text-white backdrop-blur-md shadow-xl transition-all">
      <div className="flex items-center gap-1.5">
        <Music
          className={cn(
            "w-3.5 h-3.5 text-emerald-400",
            isPlaying && !isMuted && "animate-pulse"
          )}
        />
        <span className="text-[11px] font-bold text-slate-200 whitespace-nowrap">
          Lo-Fi • {label}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setIsMuted((prev) => !prev)}
        className="p-1 rounded-full hover:bg-white/15 text-slate-200 transition-colors"
        title={isMuted ? "Nyalakan Musik Lo-Fi" : "Bisukan Musik Lo-Fi"}
      >
        {isMuted ? (
          <VolumeX className="w-3.5 h-3.5 text-red-400" />
        ) : (
          <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
        )}
      </button>

      <input
        type="range"
        min={0.05}
        max={0.7}
        step={0.05}
        value={isMuted ? 0 : volume}
        onChange={(e) => {
          const val = parseFloat(e.target.value);
          if (isMuted && val > 0) setIsMuted(false);
          setVolume(val);
        }}
        className="w-0 group-hover:w-16 opacity-0 group-hover:opacity-100 focus:w-16 focus:opacity-100 transition-all duration-200 accent-emerald-400 cursor-pointer h-1"
        aria-label="Volume Musik Lo-Fi"
      />
    </div>
  );
}
