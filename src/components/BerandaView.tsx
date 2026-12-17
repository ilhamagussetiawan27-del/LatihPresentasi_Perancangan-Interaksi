import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react';
import type {
  PracticePlanItem,
  PracticeSession,
  PresentationDeck,
  ViewId,
} from '../types';
import { formatIndonesianDate, getIndonesianGreeting } from '../utils/formatters';
import { CircularRing } from './CircularRing';

interface BerandaViewProps {
  userName: string;
  decks: PresentationDeck[];
  activeDeck: PresentationDeck;
  sessions: PracticeSession[];
  planItems: PracticePlanItem[];
  onSelectDeck: (deckId: string) => void;
  onStartPractice: (startSlideIndex?: number, singleSlideMode?: boolean) => void;
  onNavigate: (view: ViewId) => void;
  onTogglePlanItem: (planId: string) => void;
}

export function BerandaView({
  userName,
  decks,
  activeDeck,
  sessions,
  planItems,
  onSelectDeck,
  onStartPractice,
  onNavigate,
  onTogglePlanItem,
}: BerandaViewProps) {
  const deckSessions = sessions.filter((s) => s.deckId === activeDeck.id);
  const latestSession = deckSessions[0];

  const displaySessionsCount =
    activeDeck.id === 'deck-apsi'
      ? 3 + deckSessions.length
      : deckSessions.length;
  const displayWpm = latestSession ? latestSession.wpm : 148;
  const displayEee = latestSession
    ? latestSession.fillerBreakdown.eee ?? latestSession.totalFillers
    : 6;

  // Use exact prototype greeting/date feel while staying dynamic
  const greeting = getIndonesianGreeting();
  const dateLabel = formatIndonesianDate();

  const weakCount = activeDeck.weakSlideIndices.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Greeting Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              fontSize: 13,
              fontWeight: 500,
              color: 'var(--text-secondary)',
            }}
          >
            {dateLabel}
          </p>
          <h1
            style={{
              margin: '4px 0 0',
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
            }}
          >
            {greeting}, {userName}
          </h1>
        </div>

        <button
          type="button"
          className="btn-outline"
          style={{ padding: '9px 14px', fontSize: 13 }}
          onClick={() => onNavigate('upload')}
        >
          <Plus size={15} />
          <span>Siapkan presentasi baru</span>
        </button>
      </div>

      {/* Main Responsive Grid */}
      <div className="web-grid-2">
        {/* Left Column: Dark Hero Card + 3 Metrics + Primary CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="dark-hero-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <span className="pill pill-dark-subtle">
                  {activeDeck.scheduleLabel}
                </span>

                <h2
                  style={{
                    margin: '12px 0 4px',
                    fontSize: 22,
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    color: '#FFFFFF',
                  }}
                >
                  {activeDeck.title}
                </h2>

                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: 'var(--text-on-dark-muted)',
                  }}
                >
                  {activeDeck.totalDurationMinutes} menit • {activeDeck.slides.length}{' '}
                  slide • {activeDeck.audience}
                </p>
              </div>

              <CircularRing
                size={84}
                strokeWidth={7}
                progress={activeDeck.readinessScore / 100}
                trackColor="rgba(255,255,255,0.12)"
                progressColor="#10B981"
              >
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: 21,
                    fontWeight: 800,
                    color: '#FFFFFF',
                    lineHeight: 1,
                  }}
                >
                  {activeDeck.readinessScore}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: 'var(--text-on-dark-muted)',
                    marginTop: 2,
                  }}
                >
                  kesiapan
                </span>
              </CircularRing>
            </div>

            <div
              style={{
                marginTop: 16,
                paddingTop: 12,
                borderTop: '1px solid rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: weakCount > 0 ? '#FBBF24' : '#34D399',
                }}
              >
                {weakCount > 0
                  ? `Kurang ${weakCount} slide yang belum lancar`
                  : 'Semua slide sudah sesuai target waktu'}
              </span>

              {decks.length > 1 && (
                <select
                  aria-label="Pilih presentasi"
                  value={activeDeck.id}
                  onChange={(e) => onSelectDeck(e.target.value)}
                  style={{
                    background: 'rgba(255,255,255,0.1)',
                    color: '#FFFFFF',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: 99,
                    padding: '4px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {decks.map((d) => (
                    <option
                      key={d.id}
                      value={d.id}
                      style={{ color: '#111817', background: '#FFFFFF' }}
                    >
                      {d.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* 3 Metric Boxes */}
          <div className="metrics-3">
            <div className="metric-box">
              <div className="metric-box-value tabular-nums">
                {displaySessionsCount}
              </div>
              <div className="metric-box-label">sesi latihan</div>
            </div>
            <div className="metric-box">
              <div className="metric-box-value tabular-nums">
                {activeDeck.id === 'deck-apsi' && latestSession?.id === 'session-4'
                  ? 148
                  : displayWpm}
              </div>
              <div className="metric-box-label">kata / menit</div>
            </div>
            <div className="metric-box">
              <div className="metric-box-value tabular-nums">
                {activeDeck.id === 'deck-apsi' && latestSession?.id === 'session-4'
                  ? '6x'
                  : `${displayEee}x`}
              </div>
              <div className="metric-box-label">bilang "eee"</div>
            </div>
          </div>

          {/* Primary Start CTA */}
          <button
            type="button"
            className="btn-primary-dark"
            style={{ width: '100%', padding: '15px 22px', fontSize: 15 }}
            onClick={() => onStartPractice(0, false)}
          >
            <Play size={16} fill="currentColor" />
            <span>Mulai latihan</span>
          </button>
        </div>

        {/* Right Column: Rencana Latihan Hari Ini + Ringkasan Slide */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="surface-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                }}
              >
                Rencana latihan hari ini
              </h3>
              <span className="pill pill-neutral">
                {planItems.filter((p) => p.completed).length}/{planItems.length}{' '}
                selesai
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {planItems.map((item) => {
                const isAmber = item.accent === 'amber';
                return (
                  <div
                    key={item.id}
                    className="plan-item"
                    style={{
                      opacity: item.completed ? 0.65 : 1,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onTogglePlanItem(item.id)}
                      aria-label={`Tandai ${item.title} selesai`}
                      className="plan-icon-box"
                      style={{
                        border: 'none',
                        background: item.completed
                          ? 'var(--emerald-soft)'
                          : isAmber
                            ? 'var(--amber-soft)'
                            : 'var(--violet-soft)',
                        color: item.completed
                          ? 'var(--emerald-dark)'
                          : isAmber
                            ? 'var(--amber-dark)'
                            : 'var(--violet)',
                      }}
                    >
                      {item.completed ? (
                        <CheckCircle2 size={18} />
                      ) : isAmber ? (
                        <AlertCircle size={18} />
                      ) : (
                        <HelpCircle size={18} />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (item.type === 'repeat_slide') {
                          onStartPractice(item.targetSlideIndex ?? 1, true);
                        } else {
                          onNavigate('qa');
                        }
                      }}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        border: 'none',
                        background: 'transparent',
                        textAlign: 'left',
                        padding: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 14,
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            textDecoration: item.completed ? 'line-through' : 'none',
                          }}
                        >
                          {item.title}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            marginTop: 2,
                          }}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                      <ChevronRight
                        size={17}
                        style={{ color: 'var(--text-muted)', flexShrink: 0 }}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Slide Map Card (enhances desktop utility cleanly) */}
          <div className="surface-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Sparkles size={15} style={{ color: 'var(--emerald)' }} />
                <h3
                  style={{
                    margin: 0,
                    fontSize: 14,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                  }}
                >
                  Daftar slide aktif ({activeDeck.slides.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--emerald-dark)',
                  fontSize: 12,
                  fontWeight: 700,
                  padding: 0,
                }}
              >
                Lihat laporan →
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 6,
              }}
            >
              {activeDeck.slides.map((s) => {
                const isWeak = activeDeck.weakSlideIndices.includes(s.index);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onStartPractice(s.index, false)}
                    className={`pill ${isWeak ? 'pill-amber' : 'pill-neutral'}`}
                    style={{
                      border: 'none',
                      padding: '6px 10px',
                      fontSize: 12,
                    }}
                    title={`Mulai latihan dari Slide ${s.index + 1}: ${s.title}`}
                  >
                    <span>
                      {s.index + 1}. {s.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
