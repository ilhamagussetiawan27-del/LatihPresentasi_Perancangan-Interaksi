import { useState } from 'react';
import {
  ChevronLeft,
  Lock,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { PracticeSession } from '../types';
import {
  formatCompactMMSS,
  getTempoAssessment,
} from '../utils/formatters';

interface LaporanViewProps {
  sessions: PracticeSession[];
  selectedSessionId: string;
  onSelectSession: (sessionId: string) => void;
  onBack: () => void;
  onRepeatSlide: (slideIndex: number) => void;
  onGoToQA: () => void;
  onDeleteRecording: (sessionId: string) => void;
}

export function LaporanView({
  sessions,
  selectedSessionId,
  onSelectSession,
  onBack,
  onRepeatSlide,
  onGoToQA,
  onDeleteRecording,
}: LaporanViewProps) {
  const session =
    sessions.find((s) => s.id === selectedSessionId) ?? sessions[0];
  const [hoveredSlideIdx, setHoveredSlideIdx] = useState<number | null>(null);

  if (!session) {
    return (
      <div className="surface-card" style={{ textAlign: 'center', padding: 36 }}>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          Belum ada sesi latihan yang tersimpan.
        </p>
      </div>
    );
  }

  const isOnTime = session.totalActualSeconds <= session.totalTargetSeconds;
  const tempo = getTempoAssessment(session.wpm);

  const fillerEntries = Object.entries(session.fillerBreakdown).sort(
    (a, b) => b[1] - a[1]
  );
  const fillerDetailText =
    fillerEntries.length > 0
      ? fillerEntries.map(([word, count]) => `"${word}" ${count}`).join(' • ')
      : 'Tidak ada kata pengisi';

  // Find slowest slide relative to target
  const worstSlide = [...session.slideResults].sort(
    (a, b) =>
      b.actualSeconds - b.targetSeconds - (a.actualSeconds - a.targetSeconds)
  )[0];
  const repeatSlideIndex = worstSlide ? worstSlide.slideIndex : 1;

  const maxBarSeconds = Math.max(
    120,
    ...session.slideResults.map((r) => Math.max(r.actualSeconds, r.targetSeconds))
  );
  const avgTarget =
    session.slideResults.length > 0
      ? Math.round(
          session.slideResults.reduce((acc, s) => acc + s.targetSeconds, 0) /
            session.slideResults.length
        )
      : 90;
  const targetLineBottomPct = Math.min(
    90,
    Math.round((avgTarget / maxBarSeconds) * 100)
  );

  const activeHover =
    hoveredSlideIdx !== null
      ? session.slideResults.find((s) => s.slideIndex === hoveredSlideIdx)
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Sub-header */}
      <div className="view-sub-header" style={{ marginBottom: 4 }}>
        <div className="view-sub-header-left">
          <button
            type="button"
            className="back-btn"
            onClick={onBack}
            aria-label="Kembali"
          >
            <ChevronLeft size={19} />
          </button>
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 800,
                color: 'var(--text-primary)',
              }}
            >
              Laporan latihan
            </h1>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              Sesi ke-{session.sessionNumber} • {session.deckTitle}
            </p>
          </div>
        </div>

        {sessions.length > 1 && (
          <select
            aria-label="Pilih riwayat sesi"
            value={session.id}
            onChange={(e) => onSelectSession(e.target.value)}
            style={{
              borderRadius: 99,
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-surface)',
              padding: '7px 12px',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                Sesi ke-{s.sessionNumber} ({formatCompactMMSS(s.totalActualSeconds)})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="web-grid-equal">
        {/* Left: Durasi Total & Per-Slide Bar Chart */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                }}
              >
                Durasi total
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  letterSpacing: '-0.03em',
                  color: 'var(--text-primary)',
                  marginTop: 2,
                }}
              >
                {formatCompactMMSS(session.totalActualSeconds)}{' '}
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                  }}
                >
                  /{formatCompactMMSS(session.totalTargetSeconds)}
                </span>
              </div>
            </div>

            <span className={`pill ${isOnTime ? 'pill-emerald' : 'pill-amber'}`}>
              {isOnTime ? 'Tepat waktu' : 'Melebihi target'}
            </span>
          </div>

          {/* Interactive Bar Chart */}
          <div
            style={{
              position: 'relative',
              height: 150,
              paddingTop: 18,
              paddingBottom: 6,
              display: 'flex',
              alignItems: 'flex-end',
              gap: 6,
            }}
          >
            {/* Dashed Target Line */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: `${targetLineBottomPct}%`,
                borderTop: '1.5px dashed #B9C2CC',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            />

            {session.slideResults.map((slide) => {
              const heightPct = Math.max(
                14,
                Math.round((slide.actualSeconds / maxBarSeconds) * 100)
              );
              const isOver = slide.actualSeconds > slide.targetSeconds + 15;
              const isHovered = hoveredSlideIdx === slide.slideIndex;

              return (
                <button
                  key={slide.slideIndex}
                  type="button"
                  onMouseEnter={() => setHoveredSlideIdx(slide.slideIndex)}
                  onMouseLeave={() => setHoveredSlideIdx(null)}
                  onClick={() => onRepeatSlide(slide.slideIndex)}
                  title={`Slide ${slide.slideIndex + 1} (${slide.slideTitle}): ${formatCompactMMSS(
                    slide.actualSeconds
                  )}`}
                  style={{
                    flex: 1,
                    height: '100%',
                    border: 'none',
                    background: 'transparent',
                    padding: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    position: 'relative',
                    zIndex: 2,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 26,
                      height: `${heightPct}%`,
                      borderRadius: '7px 7px 4px 4px',
                      background: isOver
                        ? '#F59E0B'
                        : isHovered
                          ? '#10B981'
                          : '#D8DDE6',
                      transition: 'all 0.2s ease',
                      transform: isHovered ? 'scaleY(1.04)' : 'none',
                      transformOrigin: 'bottom',
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Chart X-axis Caption */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
              color: 'var(--text-muted)',
            }}
          >
            <span>Slide 1</span>
            <span>--- target {formatCompactMMSS(avgTarget)} / slide</span>
            <span>Slide {session.slideResults.length}</span>
          </div>

          {activeHover && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                fontSize: 12,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>
                <strong>
                  Slide {activeHover.slideIndex + 1} • {activeHover.slideTitle}
                </strong>
              </span>
              <span className="tabular-nums">
                {formatCompactMMSS(activeHover.actualSeconds)} / target{' '}
                {formatCompactMMSS(activeHover.targetSeconds)}
              </span>
            </div>
          )}
        </div>

        {/* Right: Tempo, Kata Pengisi, Insight, Privasi & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
            }}
          >
            <div className="surface-card" style={{ padding: 15 }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Tempo bicara
              </div>
              <div
                className="tabular-nums"
                style={{
                  marginTop: 6,
                  fontSize: 22,
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                }}
              >
                {session.wpm}{' '}
                <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)' }}>
                  kata/mnt
                </span>
              </div>
              <div style={{ marginTop: 8 }}>
                <span
                  className={`pill ${
                    tempo.tone === 'emerald'
                      ? 'pill-emerald'
                      : tempo.tone === 'amber'
                        ? 'pill-amber'
                        : 'pill-neutral'
                  }`}
                  style={{ fontSize: 11, padding: '4px 9px' }}
                >
                  {tempo.label}
                </span>
              </div>
            </div>

            <div className="surface-card" style={{ padding: 15 }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Kata pengisi
              </div>
              <div
                className="tabular-nums"
                style={{
                  marginTop: 6,
                  fontSize: 22,
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                }}
              >
                {session.totalFillers}x
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.35,
                }}
              >
                {fillerDetailText}
              </div>
            </div>
          </div>

          {/* Coaching Insight Card */}
          <div
            style={{
              padding: 15,
              borderRadius: 16,
              background: 'var(--violet-soft)',
              border: '1px solid var(--violet-border)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
            }}
          >
            <Sparkles
              size={17}
              style={{ color: 'var(--violet)', flexShrink: 0, marginTop: 2 }}
            />
            <p
              style={{
                margin: 0,
                fontSize: 13,
                lineHeight: 1.5,
                color: '#3B2878',
                fontWeight: 500,
              }}
            >
              {session.insightText}
            </p>
          </div>

          {/* Privacy Recording Card */}
          <div
            className="surface-card"
            style={{
              padding: '13px 15px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'var(--bg-subtle)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Lock size={15} />
                </span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    Rekaman privat
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {session.hasRecording
                      ? `Hanya di perangkat kamu • ${Math.max(
                          1,
                          Math.round((session.audioDurationSeconds ?? 840) / 60)
                        )} mnt`
                      : 'Tidak ada rekaman audio tersimpan'}
                  </div>
                </div>
              </div>

              {session.hasRecording && (
                <button
                  type="button"
                  onClick={() => onDeleteRecording(session.id)}
                  style={{
                    border: 'none',
                    background: 'var(--coral-soft)',
                    color: 'var(--coral)',
                    borderRadius: 99,
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Trash2 size={13} />
                  <span>Hapus</span>
                </button>
              )}
            </div>

            {session.hasRecording && session.audioUrl && (
              <audio
                controls
                src={session.audioUrl}
                style={{ width: '100%', height: 34 }}
              />
            )}
          </div>

          {/* Bottom Actions */}
          <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
            <button
              type="button"
              className="btn-outline"
              style={{ flex: 1, padding: '13px 14px' }}
              onClick={() => onRepeatSlide(repeatSlideIndex)}
            >
              <Play size={14} />
              <span>Ulangi slide {repeatSlideIndex + 1}</span>
            </button>
            <button
              type="button"
              className="btn-primary-dark"
              style={{ flex: 1.2, padding: '13px 16px' }}
              onClick={onGoToQA}
            >
              <span>Latihan tanya jawab</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
