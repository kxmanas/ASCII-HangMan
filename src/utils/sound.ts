let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

function playTone(
  frequency: number,
  durationSeconds: number,
  type: OscillatorType = 'square',
  gainPeak: number = 0.045,
  delaySeconds: number = 0,
  endFrequency?: number
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySeconds;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), now + durationSeconds);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSeconds + 0.02);
}

export function playCorrectSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.09, 'square', 0.035, 0);
  playTone(659.25, 0.12, 'square', 0.035, 0.07);
}

export function playFallStepSound(enabled: boolean, wrongCount: number): void {
  if (!enabled) return;
  const startFreq = Math.max(220, 440 - wrongCount * 38);
  const endFreq = Math.max(95, startFreq - 140);
  playTone(startFreq, 0.22, 'sawtooth', 0.04, 0, endFreq);
}

export function playImpactSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(260, 0.16, 'sawtooth', 0.05, 0, 75);
  playTone(110, 0.28, 'triangle', 0.07, 0.12, 48);
}

export function playVictorySound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.1, 'square', 0.035, 0);
  playTone(659.25, 0.1, 'square', 0.035, 0.09);
  playTone(783.99, 0.1, 'square', 0.035, 0.18);
  playTone(1046.5, 0.22, 'square', 0.04, 0.27);
}
