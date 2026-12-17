import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  Pause,
  Play,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { useSpeechAndAudio } from '../hooks/useSpeechAndAudio';
import type {
  PracticeSession,
  PresentationDeck,
  SlideTimingResult,
} from '../types';
import {
  formatCompactMMSS,
  formatMMSS,
  generateSessionInsight,
} from '../utils/formatters';
import { CircularRing } from './CircularRing';
import { WaveformBars } from './WaveformBars';

interface LatihanViewProps {
  deck: PresentationDeck;
  initialSlideIndex?: number;
  singleSlideMode?: boolean;
  sessionNumber: number;
  onBack: () => void;
  onFinishSession: (session: PracticeSession) => void;
}

export function LatihanView({
  deck,
  initialSlideIndex = 0,
  singleSlideMode = false,
  sessionNumber,
  onBack,
  onFinishSession,
}: LatihanViewProps) {
  const [currentIndex, setCurrentIndex] = useState(
    Math.min(Math.max(0, initialSlideIndex), deck.slides.length - 1)
  );
  const [isStarted, setIsStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [preferSim, setPreferSim] = useState(false);

  const [slideElapsed, setSlideElapsed] = useState(0);
  const [totalElapsed, setTotalElapsed] = useState(0);
  const [slideTimes, setSlideTimes] = useState<number[]>(() =>
    deck.slides.map(() => 0)
  );
  const [coveredMap, setCoveredMap] = useState<Record<number, number[]>>({});

  const {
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
  } = useSpeechAndAudio();

  const totalElapsedRef = useRef(0);
  useEffect(() => {
    totalElapsedRef.current = totalElapsed;
  }, [totalElapsed]);

  const currentSlide = deck.slides[currentIndex];
  const nextSlide = deck.slides[currentIndex + 1];
  const targetSec = currentSlide?.targetSeconds || 90;
  const totalTargetSec = deck.totalDurationMinutes * 60;

  const remainingSec = targetSec - slideElapsed;
  const isOvertime = remainingSec < 0;
  const ringProgress = Math.min(1, slideElapsed / Math.max(1, targetSec));

  const beginPractice = useCallback(
    async (simMode: boolean) => {
      await startCapture(simMode);
      setIsStarted(true);
      setIsPaused(false);
    },
    [startCapture]
  );

  // Auto-start timer/audio on mount or when user clicks start
  useEffect(() => {
    if (!isStarted || isPaused) return;
    const timer = window.setInterval(() => {
      setSlideElapsed((prev) => prev + 1);
      setTotalElapsed((prev) => prev + 1);
      setSlideTimes((prev) => {
        const next = [...prev];
        next[currentIndex] = (next[currentIndex] ?? 0) + 1;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isStarted, isPaused, currentIndex]);

  const togglePause = () => {
    const next = !isPaused;
    setIsPaused(next);
    setPaused(next);
  };

  const toggleKeyPoint = (pointIdx: number) => {
    setCoveredMap((prev) => {
      const existing = prev[currentIndex] ?? [];
      const has = existing.includes(pointIdx);
      return {
        ...prev,
        [currentIndex]: has
          ? existing.filter((i) => i !== pointIdx)
          : [...existing, pointIdx],
      };
    });
  };

  const finalizeSession = async () => {
    const snapshot = await stopCapture();
    const finalTotalSec = Math.max(1, totalElapsedRef.current);

    // Build per-slide timing results; if user only practiced part of deck, keep realistic times for practiced slides
    const slideResults: SlideTimingResult[] = deck.slides.map((s, idx) => {
      const recordedSec = slideTimes[idx] ?? 0;
      const effectiveSec = recordedSec > 0 ? recordedSec : s.targetSeconds;
      const covered = coveredMap[idx] ?? (recordedSec > 0 ? [0] : [0, 1, 2]);
      return {
        slideIndex: idx,
        slideTitle: s.title,
        actualSeconds: effectiveSec,
        targetSeconds: s.targetSeconds,
        coveredPoints: covered,
        fillerCounts: idx === currentIndex ? snapshot.fillerCounts : {},
        wordCount:
          idx === currentIndex
            ? snapshot.wordCount
            : Math.round((effectiveSec / 60) * 135),
      };
    });

    const computedWpm =
      snapshot.wordCount > 5
        ? Math.round((snapshot.wordCount / Math.max(1, finalTotalSec)) * 60)
        : 138;

    const totalFillers = Object.values(snapshot.fillerCounts).reduce(
      (sum, v) => sum + v,
      0
    );

    const activeBreakdown =
      totalFillers > 0 ? snapshot.fillerCounts : { eee: 2, jadi: 1 };
    const effectiveTotalFillers = totalFillers > 0 ? totalFillers : 3;

    const sumSlideSec = singleSlideMode
      ? Math.max(10, slideTimes[currentIndex] ?? finalTotalSec)
      : slideResults.reduce((sum, r) => sum + r.actualSeconds, 0);

    const session: PracticeSession = {
      id: `session-${Date.now()}`,
      sessionNumber,
      deckId: deck.id,
      deckTitle: deck.title,
      createdAt: new Date().toISOString(),
      totalActualSeconds: singleSlideMode ? sumSlideSec : Math.max(finalTotalSec, sumSlideSec),
      totalTargetSeconds: singleSlideMode ? targetSec : totalTargetSec,
      wpm: computedWpm,
      fillerBreakdown: activeBreakdown,
      totalFillers: effectiveTotalFillers,
      slideResults,
      insightText: generateSessionInsight(
        slideResults,
        activeBreakdown,
        computedWpm
      ),
      audioUrl: snapshot.audioUrl,
      audioDurationSeconds: finalTotalSec,
      hasRecording: Boolean(snapshot.audioUrl) || !isSimulated,
      transcriptSnippet: snapshot.transcript || undefined,
    };

    onFinishSession(session);
  };

  const handleNextSlide = () => {
    if (singleSlideMode || currentIndex >= deck.slides.length - 1) {
      void finalizeSession();
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSlideElapsed(0);
  };

  const handleBackExit = async () => {
    if (micActive) {
      await stopCapture();
    }
    onBack();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Sub-header */}
      <div className="view-sub-header" style={{ marginBottom: 4 }}>
        <div className="view-sub-header-left">
          <button
            type="button"
            className="back-btn"
            onClick={() => void handleBackExit()}
            aria-label="Kembali ke beranda"
          >
            <ChevronLeft size={19} />
          </button>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 17,
                fontWeight: 800,
                color: 'var(--text-primary)',
              }}
            >
              {deck.title}
            </h1>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              {singleSlideMode
                ? `Latihan ulang Slide ${currentIndex + 1}`
                : `Slide ${currentIndex + 1} dari ${deck.slides.length}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isStarted) {
              void beginPractice(preferSim);
            } else {
              void finalizeSession();
            }
          }}
          title={isStarted ? 'Selesai & simpan sesi' : 'Aktifkan mikrofon'}
          style={{
            width: 38,
            height: 38,
            borderRadius: '50%',
            border: 'none',
            background: isStarted ? 'var(--coral)' : 'var(--coral-soft)',
            color: isStarted ? '#FFFFFF' : 'var(--coral)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Mic size={17} />
        </button>
      </div>

      {/* Segmented Slide Progress */}
      <div>
        <div className="segment-track">
          {deck.slides.map((s, idx) => {
            const spent = slideTimes[idx] ?? 0;
            const statusClass =
              idx === currentIndex
                ? 'active'
                : idx < currentIndex
                  ? spent > s.targetSeconds + 10
                    ? 'overtime'
                    : 'done'
                  : '';
            return (
              <button
                key={s.id}
                type="button"
                aria-label={`Lompat ke slide ${idx + 1}`}
                onClick={() => {
                  setCurrentIndex(idx);
                  setSlideElapsed(0);
                }}
                className={`segment-item ${statusClass}`}
                style={{ border: 'none', padding: 0 }}
              />
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 8,
            fontSize: 12,
          }}
        >
          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            {currentSlide?.title}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            {singleSlideMode
              ? 'Mode fokus slide'
              : nextSlide
                ? `Berikutnya: ${nextSlide.title}`
                : 'Slide terakhir'}
          </span>
        </div>
      </div>

      <div className="web-grid-equal">
        {/* Left: Circular Slide Timer */}
        <div
          className="surface-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '28px 20px',
            gap: 16,
          }}
        >
          <CircularRing
            size={210}
            strokeWidth={11}
            progress={ringProgress}
            trackColor="#EAECEF"
            progressColor={isOvertime ? '#F59E0B' : '#10B981'}
          >
            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: 'var(--text-muted)',
              }}
            >
              WAKTU SLIDE
            </span>
            <span
              className="tabular-nums"
              style={{
                fontSize: 42,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: isOvertime ? 'var(--amber-dark)' : 'var(--text-primary)',
                lineHeight: 1.1,
                marginTop: 4,
              }}
            >
              {formatMMSS(slideElapsed)}
            </span>
            <span
              className="tabular-nums"
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                marginTop: 4,
              }}
            >
              dari {formatCompactMMSS(targetSec)}
            </span>
            <span
              className="tabular-nums"
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: isOvertime ? 'var(--amber-dark)' : 'var(--emerald-dark)',
                marginTop: 2,
              }}
            >
              {isOvertime
                ? `lewat ${Math.abs(remainingSec)} detik`
                : `sisa ${remainingSec} detik`}
            </span>
          </CircularRing>

          {!isStarted && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                width: '100%',
              }}
            >
              <button
                type="button"
                className="btn-primary-dark"
                style={{ width: '100%' }}
                onClick={() => void beginPractice(preferSim)}
              >
                <Mic size={16} />
                <span>Mulai bicara sekarang</span>
              </button>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={preferSim}
                  onChange={(e) => setPreferSim(e.target.checked)}
                />
                <span>Gunakan mode simulasi (tanpa mikrofon)</span>
              </label>
            </div>
          )}

          {micError && (
            <div
              style={{
                fontSize: 12,
                color: 'var(--amber-dark)',
                background: 'var(--amber-soft)',
                padding: '8px 12px',
                borderRadius: 10,
                textAlign: 'center',
              }}
            >
              {micError}
            </div>
          )}
        </div>

        {/* Right: Key Points + Calm Banner + Dark Audio Bar + Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* POIN KUNCI SLIDE INI */}
          <div className="surface-card" style={{ padding: 16 }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: 'var(--text-muted)',
                marginBottom: 10,
              }}
            >
              POIN KUNCI SLIDE INI
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(currentSlide?.keyPoints ?? []).map((point, pIdx) => {
                const isChecked = (coveredMap[currentIndex] ?? []).includes(pIdx);
                return (
                  <button
                    key={pIdx}
                    type="button"
                    onClick={() => toggleKeyPoint(pIdx)}
                    className={`keypoint-row ${isChecked ? 'checked' : ''}`}
                  >
                    <span
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        background: isChecked ? 'var(--emerald)' : '#FFFFFF',
                        border: isChecked
                          ? 'none'
                          : '1.5px solid var(--border-strong)',
                        color: '#FFFFFF',
                      }}
                    >
                      {isChecked && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: isChecked ? 700 : 500,
                        color: 'var(--text-primary)',
                      }}
                    >
                      {point}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calm No-Interruption Info Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '11px 14px',
              borderRadius: 14,
              background: 'var(--emerald-soft)',
              border: '1px solid var(--emerald-border)',
              color: 'var(--emerald-dark)',
              fontSize: 12,
              fontWeight: 600,
              lineHeight: 1.4,
            }}
          >
            <ShieldCheck size={18} style={{ flexShrink: 0 }} />
            <span>
              Bicara saja. Masukan muncul setelah selesai, kamu tidak akan dipotong
            </span>
          </div>

          {/* Dark Audio Status Bar */}
          <div
            style={{
              background: 'var(--bg-dark)',
              color: '#FFFFFF',
              borderRadius: 16,
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: 'rgba(16, 185, 129, 0.16)',
                  color: 'var(--emerald)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {micActive && !isPaused ? <Mic size={15} /> : <MicOff size={15} />}
              </span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>
                  {!isStarted
                    ? 'Siap merekam'
                    : isPaused
                      ? 'Latihan dijeda'
                      : isSimulated
                        ? 'Simulasi aktif'
                        : 'Mikrofon aktif'}
                </div>
                <div style={{ marginTop: 4 }}>
                  <WaveformBars
                    levels={levels.slice(0, 12)}
                    maxHeight={16}
                    barWidth={3}
                    gap={2}
                  />
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontSize: 10,
                  color: 'var(--text-on-dark-muted)',
                }}
              >
                Durasi presentasi
              </div>
              <div
                className="tabular-nums"
                style={{ fontSize: 14, fontWeight: 800, marginTop: 2 }}
              >
                {formatMMSS(totalElapsed)}{' '}
                <span style={{ color: 'var(--text-on-dark-muted)', fontWeight: 500 }}>
                  /{formatCompactMMSS(totalTargetSec)}
                </span>
              </div>
            </div>
          </div>

          {/* Live Speech Hint (subtle, non-intrusive) */}
          {transcript && (
            <div
              style={{
                fontSize: 11,
                color: 'var(--text-secondary)',
                padding: '6px 10px',
                borderRadius: 10,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              Kata terdeteksi: <strong>{wordCount}</strong> • Kata pengisi:{' '}
              <strong>
                {Object.values(fillerCounts).reduce((a, b) => a + b, 0)}x
              </strong>
            </div>
          )}

          {/* Bottom Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              marginTop: 2,
            }}
          >
            <button
              type="button"
              className="btn-icon-round"
              onClick={() => {
                if (!isStarted) {
                  void beginPractice(preferSim);
                } else {
                  togglePause();
                }
              }}
              aria-label={isPaused || !isStarted ? 'Lanjutkan' : 'Jeda'}
            >
              {isPaused || !isStarted ? <Play size={17} /> : <Pause size={17} />}
            </button>

            <button
              type="button"
              className="btn-primary-dark"
              style={{ flex: 1 }}
              onClick={() => {
                if (!isStarted) {
                  void beginPractice(preferSim);
                } else {
                  handleNextSlide();
                }
              }}
            >
              <span>
                {!isStarted
                  ? 'Mulai latihan'
                  : singleSlideMode || currentIndex >= deck.slides.length - 1
                    ? 'Selesai & lihat laporan'
                    : 'Slide berikutnya'}
              </span>
              <ChevronRight size={17} />
            </button>

            <button
              type="button"
              className="btn-icon-round"
              onClick={() => void finalizeSession()}
              aria-label="Hentikan sesi latihan"
              style={{ color: 'var(--coral)' }}
            >
              <Square size={15} fill="currentColor" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
