import { useCallback, useEffect, useRef, useState } from 'react';
import { detectIndonesianFillers } from '../utils/formatters';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export interface AudioSessionSnapshot {
  audioUrl?: string;
  durationSeconds: number;
  wordCount: number;
  fillerCounts: Record<string, number>;
  transcript: string;
}

export function useSpeechAndAudio() {
  const [micActive, setMicActive] = useState(false);
  const [isSimulated, setIsSimulated] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [levels, setLevels] = useState<number[]>(() => Array(20).fill(0.18));
  const [wordCount, setWordCount] = useState(0);
  const [fillerCounts, setFillerCounts] = useState<Record<string, number>>({});
  const [transcript, setTranscript] = useState('');

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const rafRef = useRef<number | null>(null);
  const simIntervalRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);
  const isPausedRef = useRef(false);

  const accumulatedFinalRef = useRef('');
  const latestInterimRef = useRef('');

  const updateTranscriptStats = useCallback((fullText: string) => {
    const clean = fullText.trim();
    const words = clean ? clean.split(/\s+/).length : 0;
    setWordCount(words);
    setFillerCounts(detectIndonesianFillers(clean));
    setTranscript(clean);
  }, []);

  const stopLoops = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (simIntervalRef.current !== null) {
      window.clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
  }, []);

  const startSimulatedLoop = useCallback(() => {
    stopLoops();
    simIntervalRef.current = window.setInterval(() => {
      if (!isRunningRef.current || isPausedRef.current) {
        setLevels(Array(20).fill(0.15));
        return;
      }
      setLevels(
        Array.from({ length: 20 }, (_, i) => {
          const wave = Math.sin(Date.now() / 160 + i * 0.55) * 0.32 + 0.48;
          const jitter = Math.random() * 0.32;
          return Math.min(1, Math.max(0.14, wave * 0.65 + jitter));
        })
      );
    }, 90);
  }, [stopLoops]);

  const startAnalyserLoop = useCallback(() => {
    stopLoops();
    const analyser = analyserRef.current;
    if (!analyser) return;
    const buffer = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!isRunningRef.current) return;
      if (isPausedRef.current) {
        setLevels(Array(20).fill(0.14));
      } else {
        analyser.getByteFrequencyData(buffer);
        const next: number[] = [];
        const step = Math.max(1, Math.floor(buffer.length / 20));
        for (let i = 0; i < 20; i++) {
          const val = buffer[i * step] / 255;
          next.push(Math.max(0.14, Math.min(1, val * 1.45)));
        }
        setLevels(next);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [stopLoops]);

  const startCapture = useCallback(
    async (preferSimulation = false) => {
      setMicError(null);
      accumulatedFinalRef.current = '';
      latestInterimRef.current = '';
      setWordCount(0);
      setFillerCounts({});
      setTranscript('');
      chunksRef.current = [];
      isRunningRef.current = true;
      isPausedRef.current = false;

      if (preferSimulation) {
        setIsSimulated(true);
        setMicActive(true);
        startSimulatedLoop();
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          audioCtxRef.current = ctx;
          analyserRef.current = analyser;
          startAnalyserLoop();
        } else {
          startSimulatedLoop();
        }

        if (typeof MediaRecorder !== 'undefined') {
          const recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunksRef.current.push(ev.data);
          };
          recorder.start(500);
          recorderRef.current = recorder;
        }

        const win = window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        };
        const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

        if (RecognitionCtor) {
          const rec = new RecognitionCtor();
          rec.lang = 'id-ID';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (event) => {
            let interim = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const res = event.results[i];
              const txt = res[0]?.transcript ?? '';
              if (res.isFinal) {
                accumulatedFinalRef.current += ` ${txt}`;
              } else {
                interim += ` ${txt}`;
              }
            }
            latestInterimRef.current = interim;
            updateTranscriptStats(
              `${accumulatedFinalRef.current} ${latestInterimRef.current}`
            );
          };
          rec.onerror = () => {
            // Keep audio recording running even if speech API stops
          };
          rec.onend = () => {
            if (isRunningRef.current && !isPausedRef.current) {
              try {
                rec.start();
              } catch {
                // ignore restart race
              }
            }
          };
          try {
            rec.start();
            recognitionRef.current = rec;
          } catch {
            // ignore
          }
        }

        setIsSimulated(false);
        setMicActive(true);
      } catch {
        setMicError(
          'Mikrofon tidak diizinkan atau tidak tersedia — beralih ke mode simulasi agar timer tetap berjalan.'
        );
        setIsSimulated(true);
        setMicActive(true);
        startSimulatedLoop();
      }
    },
    [startAnalyserLoop, startSimulatedLoop, updateTranscriptStats]
  );

  const setPaused = useCallback((paused: boolean) => {
    isPausedRef.current = paused;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        if (paused && recorderRef.current.state === 'recording') {
          recorderRef.current.pause();
        } else if (!paused && recorderRef.current.state === 'paused') {
          recorderRef.current.resume();
        }
      } catch {
        // ignore unsupported pause
      }
    }
  }, []);

  const stopCapture = useCallback(async (): Promise<AudioSessionSnapshot> => {
    isRunningRef.current = false;
    isPausedRef.current = false;
    stopLoops();
    setLevels(Array(20).fill(0.16));
    setMicActive(false);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    let audioUrl: string | undefined;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      audioUrl = await new Promise<string | undefined>((resolve) => {
        recorder.onstop = () => {
          if (chunksRef.current.length > 0) {
            const blob = new Blob(chunksRef.current, {
              type: recorder.mimeType || 'audio/webm',
            });
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(undefined);
          }
        };
        try {
          recorder.stop();
        } catch {
          resolve(undefined);
        }
      });
    }
    recorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (audioCtxRef.current) {
      try {
        await audioCtxRef.current.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
      analyserRef.current = null;
    }

    const fullText = `${accumulatedFinalRef.current} ${latestInterimRef.current}`.trim();
    const words = fullText ? fullText.split(/\s+/).length : 0;

    return {
      audioUrl,
      durationSeconds: 0,
      wordCount: words,
      fillerCounts: detectIndonesianFillers(fullText),
      transcript: fullText,
    };
  }, [stopLoops]);

  useEffect(() => {
    return () => {
      isRunningRef.current = false;
      stopLoops();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [stopLoops]);

  return {
    micActive,
    isSimulated,
    micError,
    levels,
    wordCount,
    fillerCounts,
    transcript,
    startCapture,
    setPaused,
    stopCapture,
  };
}
