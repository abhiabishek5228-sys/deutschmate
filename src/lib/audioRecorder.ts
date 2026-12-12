export interface RecordedAudioResult {
  blob: Blob;
  url: string;
  mimeType: 'audio/wav';
  durationMs: number;
}

export type MicrophonePermissionError =
  | 'permission-denied'
  | 'no-microphone'
  | 'unsupported'
  | 'unknown';

function downsampleBuffer(
  buffer: Float32Array,
  inputSampleRate: number,
  targetSampleRate = 16000,
): Float32Array {
  if (inputSampleRate === targetSampleRate) {
    return buffer;
  }
  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.max(1, Math.round(buffer.length / ratio));
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function encodeWavFromSamples(samples: Float32Array, sampleRate = 16000): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([view], { type: 'audio/wav' });
}

export function classifyMicrophoneError(err: unknown): MicrophonePermissionError {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return 'unsupported';
  }
  const name = (err as { name?: string })?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'permission-denied';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'no-microphone';
  }
  return 'unknown';
}

export class VoiceRecorderController {
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private chunks: Float32Array[] = [];
  private inputSampleRate = 48000;
  private startedAt = 0;

  async start(onVolumeLevel?: (level01: number) => void): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      const err = new Error('Microphone recording is not supported in this browser.');
      err.name = 'UnsupportedError';
      throw err;
    }

    this.chunks = [];
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = new AudioCtx();
    this.inputSampleRate = this.audioCtx.sampleRate;
    this.sourceNode = this.audioCtx.createMediaStreamSource(this.stream);
    this.processorNode = this.audioCtx.createScriptProcessor(4096, 1, 1);

    this.processorNode.onaudioprocess = (ev) => {
      const input = ev.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input.length);
      copy.set(input);
      this.chunks.push(copy);

      if (onVolumeLevel) {
        let sum = 0;
        for (let i = 0; i < input.length; i++) {
          sum += input[i] * input[i];
        }
        const rms = Math.sqrt(sum / input.length);
        onVolumeLevel(Math.min(1, rms * 6));
      }
    };

    this.sourceNode.connect(this.processorNode);
    this.processorNode.connect(this.audioCtx.destination);
    this.startedAt = Date.now();
  }

  async stop(): Promise<RecordedAudioResult> {
    const durationMs = Math.max(0, Date.now() - this.startedAt);
    this.cleanupNodes();

    const totalLen = this.chunks.reduce((acc, c) => acc + c.length, 0);
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const chunk of this.chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    const downsampled = downsampleBuffer(merged, this.inputSampleRate, 16000);
    const wavBlob = encodeWavFromSamples(downsampled, 16000);
    const url = URL.createObjectURL(wavBlob);

    return {
      blob: wavBlob,
      url,
      mimeType: 'audio/wav',
      durationMs,
    };
  }

  cancel(): void {
    this.cleanupNodes();
    this.chunks = [];
  }

  private cleanupNodes(): void {
    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode.onaudioprocess = null;
      this.processorNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}

export interface ContinuousMicCallbacks {
  onVolumeLevel?: (level01: number) => void;
  onUtteranceReady: (audio: RecordedAudioResult) => void;
  onStateChange?: (state: 'listening' | 'paused' | 'stopped') => void;
  onError?: (err: unknown) => void;
}

export class ContinuousMicController {
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private inputSampleRate = 48000;
  private active = false;
  private paused = false;
  private speechDetected = false;
  private speechStartedAt = 0;
  private silenceStartedAt = 0;
  private chunks: Float32Array[] = [];
  private callbacks: ContinuousMicCallbacks | null = null;

  private readonly SPEECH_RMS_THRESHOLD = 0.025;
  private readonly SILENCE_COMMIT_MS = 1150;
  private readonly MIN_SPEECH_MS = 380;

  async start(callbacks: ContinuousMicCallbacks): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      const err = new Error('Microphone recording is not supported in this browser.');
      err.name = 'UnsupportedError';
      throw err;
    }

    this.stopAll();
    this.callbacks = callbacks;

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = new AudioCtx();
    this.inputSampleRate = this.audioCtx.sampleRate;
    this.sourceNode = this.audioCtx.createMediaStreamSource(this.stream);
    this.processorNode = this.audioCtx.createScriptProcessor(4096, 1, 1);

    this.active = true;
    this.paused = false;
    this.resetSegment();
    this.callbacks.onStateChange?.('listening');

    this.processorNode.onaudioprocess = (ev) => {
      if (!this.active || this.paused) {
        this.callbacks?.onVolumeLevel?.(0);
        return;
      }

      const input = ev.inputBuffer.getChannelData(0);
      let sum = 0;
      for (let i = 0; i < input.length; i++) {
        sum += input[i] * input[i];
      }
      const rms = Math.sqrt(sum / input.length);
      this.callbacks?.onVolumeLevel?.(Math.min(1, rms * 6));

      const copy = new Float32Array(input.length);
      copy.set(input);
      this.chunks.push(copy);
      // Trim leading pre-roll if idle > ~1.5s
      if (!this.speechDetected && this.chunks.length > 12) {
        this.chunks.shift();
      }

      const now = Date.now();
      if (rms >= this.SPEECH_RMS_THRESHOLD) {
        if (!this.speechDetected) {
          this.speechDetected = true;
          this.speechStartedAt = now;
        }
        this.silenceStartedAt = 0;
      } else if (this.speechDetected) {
        if (!this.silenceStartedAt) {
          this.silenceStartedAt = now;
        } else if (now - this.silenceStartedAt >= this.SILENCE_COMMIT_MS) {
          const spokenMs = now - this.speechStartedAt;
          if (spokenMs >= this.MIN_SPEECH_MS) {
            this.emitSegment(spokenMs);
          } else {
            this.resetSegment();
          }
        }
      }
    };

    this.sourceNode.connect(this.processorNode);
    this.processorNode.connect(this.audioCtx.destination);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.resetSegment();
    }
    if (this.active) {
      this.callbacks?.onStateChange?.(paused ? 'paused' : 'listening');
    }
  }

  flushNow(): void {
    if (!this.active || this.chunks.length === 0) return;
    const durationMs = this.speechStartedAt ? Date.now() - this.speechStartedAt : 1000;
    this.emitSegment(durationMs);
  }

  private resetSegment(): void {
    this.chunks = [];
    this.speechDetected = false;
    this.speechStartedAt = 0;
    this.silenceStartedAt = 0;
  }

  private emitSegment(durationMs: number): void {
    const captured = this.chunks.slice();
    this.resetSegment();
    if (captured.length === 0) return;

    const totalLen = captured.reduce((acc, c) => acc + c.length, 0);
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const chunk of captured) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    const downsampled = downsampleBuffer(merged, this.inputSampleRate, 16000);
    const wavBlob = encodeWavFromSamples(downsampled, 16000);
    const url = URL.createObjectURL(wavBlob);
    this.callbacks?.onUtteranceReady({
      blob: wavBlob,
      url,
      mimeType: 'audio/wav',
      durationMs: Math.max(0, durationMs),
    });
  }

  isActive(): boolean {
    return this.active;
  }

  stopAll(): void {
    this.active = false;
    this.paused = false;
    this.resetSegment();
    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode.onaudioprocess = null;
      this.processorNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
    this.callbacks?.onStateChange?.('stopped');
  }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export interface SpeechPlaybackHandle {
  engine: 'gemini-tts' | 'browser-speech';
  stop: () => void;
}

export interface SpeechStatusNotice {
  level: 'info' | 'warning';
  message: string;
}

export const SPEECH_SPEED_PRESETS = [
  { rate: 0.7, label: 'Slow', shortLabel: '0.7x' },
  { rate: 1.0, label: 'Normal', shortLabel: '1.0x' },
  { rate: 1.15, label: 'Fast', shortLabel: '1.15x' },
] as const;

export function normalizeSpeechRateBucket(rate = 1.0): 'slow' | 'normal' | 'fast' {
  if (rate <= 0.82) return 'slow';
  if (rate >= 1.08) return 'fast';
  return 'normal';
}

export interface TtsAudioEntry {
  audioBase64: string;
  mimeType: string;
}

const MAX_TTS_CACHE_ENTRIES = 45;
const ttsAudioCache = new Map<string, TtsAudioEntry>();
const inFlightPrefetches = new Set<string>();
const speechStatusListeners = new Set<(notice: SpeechStatusNotice | null) => void>();

export function buildTtsCacheKey(text: string, rate = 1.0): string {
  return `${normalizeSpeechRateBucket(rate)}:${text.trim()}`;
}

export function getCachedTtsEntry(text: string, rate = 1.0): TtsAudioEntry | null {
  const key = buildTtsCacheKey(text, rate);
  const existing = ttsAudioCache.get(key);
  if (!existing) return null;
  // Refresh LRU order
  ttsAudioCache.delete(key);
  ttsAudioCache.set(key, existing);
  return existing;
}

export function setCachedTtsEntry(text: string, rate: number, entry: TtsAudioEntry): void {
  const key = buildTtsCacheKey(text, rate);
  if (ttsAudioCache.has(key)) {
    ttsAudioCache.delete(key);
  } else if (ttsAudioCache.size >= MAX_TTS_CACHE_ENTRIES) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey) {
      ttsAudioCache.delete(oldestKey);
    }
  }
  ttsAudioCache.set(key, entry);
}

export function clearTtsCache(): void {
  ttsAudioCache.clear();
  inFlightPrefetches.clear();
}

function emitSpeechStatus(notice: SpeechStatusNotice | null): void {
  speechStatusListeners.forEach((cb) => {
    try {
      cb(notice);
    } catch {
      // Ignore listener errors
    }
  });
}

export function subscribeSpeechStatus(
  cb: (notice: SpeechStatusNotice | null) => void,
): () => void {
  speechStatusListeners.add(cb);
  return () => {
    speechStatusListeners.delete(cb);
  };
}

export interface SpeechSequenceStep {
  text: string;
  rate?: number;
  pauseAfterMs?: number;
}

export interface SpeechControllerDeps {
  fetchTts: (
    text: string,
    rate: number,
    signal: AbortSignal,
  ) => Promise<{ audioBase64?: string; mimeType?: string } | null>;
  playAudioData: (
    mimeType: string,
    audioBase64: string,
    rate: number,
    onDone: () => void,
  ) => Promise<() => void>;
  speakBrowser: (text: string, rate: number, onDone: () => void) => (() => void) | null;
  cancelBrowser: () => void;
  now?: () => number;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
  onFallbackStatus?: (notice: SpeechStatusNotice | null) => void;
}

function defaultSleep(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function createSingleSpeechController(deps: SpeechControllerDeps) {
  let playbackToken = 0;
  let activeAbortController: AbortController | null = null;
  let activeStopHandle: (() => void) | null = null;
  let activeOnFinished: (() => void) | null = null;
  let isActive = false;
  let lastTriggerText = '';
  let lastTriggerRate = 1.0;
  let lastTriggerAt = 0;

  const nowFn = deps.now ?? (() => Date.now());
  const sleepFn = deps.sleep ?? defaultSleep;

  const finishToken = (token: number) => {
    if (token !== playbackToken) return;
    isActive = false;
    activeStopHandle = null;
    activeAbortController = null;
    const cb = activeOnFinished;
    activeOnFinished = null;
    cb?.();
  };

  const stop = () => {
    playbackToken += 1;
    isActive = false;
    if (activeAbortController) {
      try {
        activeAbortController.abort();
      } catch {
        // Ignore abort error
      }
      activeAbortController = null;
    }
    if (activeStopHandle) {
      const stopFn = activeStopHandle;
      activeStopHandle = null;
      try {
        stopFn();
      } catch {
        // Ignore stop cleanup failure
      }
    }
    try {
      deps.cancelBrowser();
    } catch {
      // Ignore browser speech cancel error
    }
    const prevDone = activeOnFinished;
    activeOnFinished = null;
    prevDone?.();
  };

  const runSingleStep = async (
    myToken: number,
    cleanText: string,
    rate: number,
    controller: AbortController,
  ): Promise<'gemini-tts' | 'browser-speech' | 'aborted' | 'unavailable'> => {
    try {
      const data = await deps.fetchTts(cleanText, rate, controller.signal);
      if (myToken !== playbackToken || controller.signal.aborted) {
        return 'aborted';
      }

      if (data?.audioBase64) {
        let finished = false;
        let resolved = false;
        const audioOutcome = await new Promise<'gemini-tts' | 'aborted' | 'failed'>((resolve) => {
          const finishStep = () => {
            if (finished) return;
            finished = true;
            if (!resolved) {
              resolved = true;
              resolve(myToken === playbackToken ? 'gemini-tts' : 'aborted');
            }
          };
          deps
            .playAudioData(
              data.mimeType || 'audio/wav',
              data.audioBase64!,
              rate,
              finishStep,
            )
            .then((stopAudio) => {
              if (myToken !== playbackToken || controller.signal.aborted) {
                stopAudio();
                if (!resolved) {
                  resolved = true;
                  resolve('aborted');
                }
                return;
              }
              activeStopHandle = () => {
                stopAudio();
                finishStep();
              };
            })
            .catch(() => {
              if (!resolved) {
                resolved = true;
                resolve(
                  myToken === playbackToken && !controller.signal.aborted
                    ? 'failed'
                    : 'aborted',
                );
              }
            });
        });
        if (audioOutcome !== 'failed') {
          return audioOutcome;
        }
        deps.onFallbackStatus?.({
          level: 'info',
          message: 'Using device German voice for instant playback.',
        });
      }
    } catch {
      if (myToken !== playbackToken || controller.signal.aborted) {
        return 'aborted';
      }
      deps.onFallbackStatus?.({
        level: 'info',
        message: 'Using device German voice for instant playback.',
      });
    }

    if (myToken !== playbackToken || controller.signal.aborted) {
      return 'aborted';
    }

    return await new Promise<'browser-speech' | 'aborted' | 'unavailable'>((resolve) => {
      let completed = false;
      const done = () => {
        if (completed) return;
        completed = true;
        resolve(myToken === playbackToken ? 'browser-speech' : 'aborted');
      };
      const stopSpeech = deps.speakBrowser(cleanText, rate, done);
      if (!stopSpeech) {
        completed = true;
        resolve('unavailable');
        return;
      }
      if (myToken !== playbackToken || controller.signal.aborted) {
        stopSpeech();
        completed = true;
        resolve('aborted');
        return;
      }
      activeStopHandle = () => {
        stopSpeech();
        done();
      };
    });
  };

  const play = async (
    text: string,
    rate = 1.0,
    onFinished?: () => void,
  ): Promise<SpeechPlaybackHandle> => {
    const cleanText = text.trim();
    if (!cleanText) {
      onFinished?.();
      return { engine: 'browser-speech', stop: () => {} };
    }

    const nowMs = nowFn();
    if (
      isActive &&
      lastTriggerText === cleanText &&
      Math.abs(lastTriggerRate - rate) < 0.01 &&
      nowMs - lastTriggerAt < 250
    ) {
      if (onFinished) {
        const prevCb = activeOnFinished;
        activeOnFinished = () => {
          prevCb?.();
          onFinished();
        };
      }
      return { engine: 'gemini-tts', stop };
    }

    stop();

    playbackToken += 1;
    const myToken = playbackToken;
    isActive = true;
    lastTriggerText = cleanText;
    lastTriggerRate = rate;
    lastTriggerAt = nowMs;
    activeOnFinished = onFinished ?? null;
    deps.onFallbackStatus?.(null);

    const controller = new AbortController();
    activeAbortController = controller;

    const outcome = await runSingleStep(myToken, cleanText, rate, controller);
    if (outcome === 'unavailable') {
      deps.onFallbackStatus?.({
        level: 'warning',
        message: 'Voice playback is unavailable on this browser. Check mute or audio permissions.',
      });
      finishToken(myToken);
      throw new Error('Speech playback is unavailable in this environment.');
    }

    if (myToken === playbackToken) {
      finishToken(myToken);
    }

    return {
      engine: outcome === 'browser-speech' ? 'browser-speech' : 'gemini-tts',
      stop: () => {
        if (myToken === playbackToken) {
          stop();
        }
      },
    };
  };

  const playSequence = async (
    steps: SpeechSequenceStep[],
    onFinished?: () => void,
  ): Promise<SpeechPlaybackHandle> => {
    const validSteps = steps.filter((s) => s.text.trim().length > 0);
    if (validSteps.length === 0) {
      onFinished?.();
      return { engine: 'browser-speech', stop: () => {} };
    }

    stop();

    playbackToken += 1;
    const myToken = playbackToken;
    isActive = true;
    lastTriggerText = validSteps.map((s) => s.text.trim()).join('|');
    lastTriggerRate = validSteps[0].rate ?? 1.0;
    lastTriggerAt = nowFn();
    activeOnFinished = onFinished ?? null;
    deps.onFallbackStatus?.(null);

    const controller = new AbortController();
    activeAbortController = controller;

    let lastEngine: 'gemini-tts' | 'browser-speech' = 'gemini-tts';
    for (let i = 0; i < validSteps.length; i += 1) {
      if (myToken !== playbackToken || controller.signal.aborted) {
        return { engine: lastEngine, stop: () => {} };
      }
      const step = validSteps[i];
      const outcome = await runSingleStep(
        myToken,
        step.text.trim(),
        step.rate ?? 1.0,
        controller,
      );
      if (outcome === 'aborted') {
        return { engine: lastEngine, stop: () => {} };
      }
      if (outcome === 'unavailable') {
        deps.onFallbackStatus?.({
          level: 'warning',
          message: 'Voice playback is unavailable on this browser. Check mute or audio permissions.',
        });
        finishToken(myToken);
        throw new Error('Speech playback is unavailable in this environment.');
      }
      lastEngine = outcome;

      if (i < validSteps.length - 1 && (step.pauseAfterMs ?? 0) > 0) {
        await sleepFn(step.pauseAfterMs ?? 0, controller.signal);
      }
    }

    if (myToken === playbackToken) {
      finishToken(myToken);
    }

    return {
      engine: lastEngine,
      stop: () => {
        if (myToken === playbackToken) {
          stop();
        }
      },
    };
  };

  return { play, playSequence, stop };
}

export const FAST_TTS_TIMEOUT_MS = 800;

let audioWarmedUp = false;
let warmAudioCtx: AudioContext | null = null;

/**
 * Pre-warms browser Web Speech voices and unlocks AudioContext on a user gesture
 * so first spoken audio on mobile & desktop plays immediately with zero cold-start lag.
 */
export function prewarmAudioEngine(): void {
  if (typeof window === 'undefined') return;
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // Ignore restricted browser voice registry access
    }
  }
  if (audioWarmedUp) return;
  audioWarmedUp = true;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      warmAudioCtx = warmAudioCtx ?? new AudioCtx();
      if (warmAudioCtx.state === 'suspended') {
        void warmAudioCtx.resume().catch(() => {});
      }
      const buffer = warmAudioCtx.createBuffer(1, 1, 22050);
      const src = warmAudioCtx.createBufferSource();
      src.buffer = buffer;
      src.connect(warmAudioCtx.destination);
      src.start(0);
    }
  } catch {
    // Ignore AudioContext unlock errors when called outside gesture
  }
}

async function fetchTtsWithCacheAndTimeout(
  text: string,
  rate: number,
  signal: AbortSignal,
  timeoutMs = FAST_TTS_TIMEOUT_MS,
): Promise<TtsAudioEntry | null> {
  const cached = getCachedTtsEntry(text, rate);
  if (cached) {
    return cached;
  }

  const timeoutController = new AbortController();
  const onParentAbort = () => timeoutController.abort();
  signal.addEventListener('abort', onParentAbort, { once: true });
  const timer = setTimeout(() => timeoutController.abort(), timeoutMs);

  try {
    const resp = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, rate }),
      signal: timeoutController.signal,
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { audioBase64?: string; mimeType?: string };
    if (json?.audioBase64) {
      const entry: TtsAudioEntry = {
        audioBase64: json.audioBase64,
        mimeType: json.mimeType || 'audio/wav',
      };
      setCachedTtsEntry(text, rate, entry);
      return entry;
    }
    return null;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onParentAbort);
  }
}

function resolveGermanSpeechVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === 'de-de') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('de')) ||
    null
  );
}

// Warm up mobile speechSynthesis voice registry early when possible
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.getVoices();
  } catch {
    // Ignore warmup failures in restricted browsers
  }
}

const defaultSpeechController = createSingleSpeechController({
  fetchTts: (text, rate, signal) =>
    fetchTtsWithCacheAndTimeout(text, rate, signal, FAST_TTS_TIMEOUT_MS),
  playAudioData: async (mimeType, audioBase64, rate, onDone) => {
    const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
    audio.playbackRate = rate <= 0.8 ? 0.9 : Math.min(1.3, rate);
    const cleanup = () => {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.currentTime = 0;
    };
    audio.onended = () => {
      audio.onended = null;
      audio.onerror = null;
      onDone();
    };
    audio.onerror = () => {
      audio.onended = null;
      audio.onerror = null;
      onDone();
    };
    await audio.play();
    return cleanup;
  },
  speakBrowser: (text, rate, onDone) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return null;
    }

    let cancelled = false;
    let voiceTimer: ReturnType<typeof setTimeout> | null = null;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;
    const synth = window.speechSynthesis;

    const cleanupTimers = () => {
      if (voiceTimer) {
        clearTimeout(voiceTimer);
        voiceTimer = null;
      }
      if (safetyTimer) {
        clearTimeout(safetyTimer);
        safetyTimer = null;
      }
    };

    const startSpeak = () => {
      if (cancelled) return;
      try {
        synth.cancel();
      } catch {
        // Ignore cancel failures
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'de-DE';
      utter.rate = Math.max(0.55, Math.min(1.4, rate));
      const deVoice = resolveGermanSpeechVoice();
      if (deVoice) {
        utter.voice = deVoice;
      }
      const finish = () => {
        cleanupTimers();
        utter.onend = null;
        utter.onerror = null;
        if (!cancelled) {
          onDone();
        }
      };
      utter.onend = finish;
      utter.onerror = finish;
      // Mobile browsers sometimes fail to fire onend on short utterances
      const estimatedMs = Math.max(2500, Math.min(18000, Math.round((text.length * 95) / Math.max(0.5, rate))));
      safetyTimer = setTimeout(finish, estimatedMs);
      synth.speak(utter);
    };

    if (synth.getVoices().length === 0 && typeof synth.addEventListener === 'function') {
      const onVoices = () => {
        synth.removeEventListener('voiceschanged', onVoices);
        if (voiceTimer) {
          clearTimeout(voiceTimer);
          voiceTimer = null;
        }
        startSpeak();
      };
      synth.addEventListener('voiceschanged', onVoices, { once: true });
      voiceTimer = setTimeout(() => {
        synth.removeEventListener('voiceschanged', onVoices);
        startSpeak();
      }, 220);
    } else {
      startSpeak();
    }

    return () => {
      cancelled = true;
      cleanupTimers();
      try {
        synth.cancel();
      } catch {
        // Ignore cancel failure
      }
    };
  },
  cancelBrowser: () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  },
  onFallbackStatus: (notice) => {
    emitSpeechStatus(notice);
  },
});

export function stopActiveSpeech(): void {
  defaultSpeechController.stop();
}

export async function playGermanSpeech(
  text: string,
  rate = 1.0,
  onFinished?: () => void,
): Promise<SpeechPlaybackHandle> {
  return defaultSpeechController.play(text, rate, onFinished);
}

export async function playAlphabetSequence(
  letterText: string,
  sampleWordText: string,
  rate = 1.0,
  onFinished?: () => void,
): Promise<SpeechPlaybackHandle> {
  const cleanLetter = letterText.trim();
  const cleanSample = sampleWordText.trim();
  const slowLetterRate = Math.min(rate, 0.72);
  const clearSampleRate = Math.min(rate, 0.95);
  const steps: SpeechSequenceStep[] = [
    { text: cleanLetter, rate: slowLetterRate, pauseAfterMs: 380 },
    { text: cleanLetter, rate: slowLetterRate, pauseAfterMs: 320 },
  ];
  if (cleanSample) {
    steps.push({ text: cleanSample, rate: clearSampleRate });
  }
  return defaultSpeechController.playSequence(steps, onFinished);
}

export async function prefetchGermanSpeech(
  texts: string[],
  rate = 1.0,
): Promise<void> {
  if (typeof fetch === 'undefined') return;
  const uniqueTexts = Array.from(
    new Set(texts.map((t) => t.trim()).filter((t) => t.length > 0 && t.length <= 240)),
  ).slice(0, 6);

  for (const text of uniqueTexts) {
    const key = buildTtsCacheKey(text, rate);
    if (getCachedTtsEntry(text, rate) || inFlightPrefetches.has(key)) {
      continue;
    }
    inFlightPrefetches.add(key);
    const controller = new AbortController();
    void fetchTtsWithCacheAndTimeout(text, rate, controller.signal, FAST_TTS_TIMEOUT_MS)
      .catch(() => null)
      .finally(() => {
        inFlightPrefetches.delete(key);
      });
  }
}

export interface PipelinedSpeechSession {
  pushSentence: (sentence: string) => void;
  finishStream: () => void;
  stop: () => void;
}

export function createPipelinedSpeechQueue(options: {
  playSentence: (sentence: string) => Promise<unknown>;
  prefetchSentence?: (sentence: string) => void;
  stopAll: () => void;
  onAllFinished?: () => void;
}): PipelinedSpeechSession {
  const queue: string[] = [];
  let running = false;
  let streamEnded = false;
  let aborted = false;
  let finishedNotified = false;

  const notifyDoneOnce = () => {
    if (finishedNotified) return;
    finishedNotified = true;
    options.onAllFinished?.();
  };

  const pump = async () => {
    if (running || aborted) return;
    running = true;
    try {
      while (!aborted && queue.length > 0) {
        const next = queue.shift()!;
        if (queue.length > 0) {
          options.prefetchSentence?.(queue[0]);
        }
        try {
          await options.playSentence(next);
        } catch {
          // Continue to remaining queued sentences or finish cleanly
        }
      }
    } finally {
      running = false;
      if (!aborted && streamEnded && queue.length === 0) {
        notifyDoneOnce();
      }
    }
  };

  return {
    pushSentence: (sentence: string) => {
      const clean = sentence.trim();
      if (!clean || aborted) return;
      if (running || queue.length > 0) {
        options.prefetchSentence?.(clean);
      }
      queue.push(clean);
      void pump();
    },
    finishStream: () => {
      streamEnded = true;
      if (!aborted && !running && queue.length === 0) {
        notifyDoneOnce();
      }
    },
    stop: () => {
      aborted = true;
      queue.length = 0;
      options.stopAll();
      notifyDoneOnce();
    },
  };
}

export function createKlaraSpeechPipeline(
  rate = 1.0,
  onAllFinished?: () => void,
): PipelinedSpeechSession {
  prewarmAudioEngine();
  stopActiveSpeech();
  return createPipelinedSpeechQueue({
    playSentence: (sentence) => playGermanSpeech(sentence, rate),
    prefetchSentence: (sentence) => {
      void prefetchGermanSpeech([sentence], rate);
    },
    stopAll: () => stopActiveSpeech(),
    onAllFinished,
  });
}
