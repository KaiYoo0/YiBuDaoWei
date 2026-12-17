/**
 * 轻量提示音（WebAudio）。各端共用；不支持则静默。
 * 从 stub 抽出，避免 stub ↔ adapter 循环依赖。
 */
import { getSettings } from './settingsBridge';
import type { PlatformAudio } from './types';

let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioCtx(): AudioContext | null {
  try {
    const AC =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext
        : undefined;
    if (!AC) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AC();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playSoftBeep(kind: string): void {
  try {
    const ctx = getSharedAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const map: Record<string, number> = {
      click: 780,
      cell: 660,
      hint: 920,
      undo: 440,
      reset: 380,
      invalid: 240,
      star1: 660,
      star2: 880,
      star3: 1175,
      star: 880,
    };
    const freq = map[kind] ?? 540;
    osc.frequency.value = freq;
    const isStar = kind.startsWith('star');
    osc.type =
      kind === 'invalid' ? 'square' : isStar || kind === 'click' ? 'sine' : 'triangle';
    const peak =
      kind === 'invalid'
        ? 0.72
        : kind === 'click'
          ? 0.28
          : kind === 'cell'
            ? 0.58
            : isStar
              ? 0.55
              : 0.5;
    const dur =
      kind === 'click' ? 0.05 : kind === 'cell' ? 0.09 : isStar ? 0.22 : 0.14;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime;
    if (isStar) {
      osc.frequency.setValueAtTime(freq * 0.85, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    }
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // 自动播放策略 / 不支持：静默
  }
}

export function createStubAudio(): PlatformAudio {
  return {
    play(id) {
      if (!getSettings().sfx) return;
      playSoftBeep(String(id));
    },
    stop(id) {
      void id;
    },
  };
}
