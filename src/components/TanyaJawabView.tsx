import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Mic,
  Plus,
  Sparkles,
  Square,
} from 'lucide-react';
import { useSpeechAndAudio } from '../hooks/useSpeechAndAudio';
import type { QAQuestion } from '../types';
import { formatMMSS } from '../utils/formatters';
import { WaveformBars } from './WaveformBars';

interface TanyaJawabViewProps {
  questions: QAQuestion[];
  onBack: () => void;
  onUpdateQuestion: (questionId: string, patch: Partial<QAQuestion>) => void;
  onAddQuestion: (question: QAQuestion) => void;
}

export function TanyaJawabView({
  questions,
  onBack,
  onUpdateQuestion,
  onAddQuestion,
}: TanyaJawabViewProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customText, setCustomText] = useState('');

  const { levels, micActive, startCapture, stopCapture } = useSpeechAndAudio();

  const currentQuestion = questions[currentIdx] ?? questions[0];

  useEffect(() => {
    if (!isRecording) return;
    const t = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [isRecording]);

  const startAnswering = async () => {
    setElapsed(0);
    setIsRecording(true);
    await startCapture(false);
  };

  const stopAnswering = async (advance = true) => {
    const snap = await stopCapture();
    setIsRecording(false);

    if (currentQuestion) {
      onUpdateQuestion(currentQuestion.id, {
        answeredSeconds: Math.max(1, elapsed),
        answerTranscript: snap.transcript || undefined,
        answerAudioUrl: snap.audioUrl,
        skipped: false,
      });
    }

    if (advance && currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
      setElapsed(0);
    }
  };

  const handleSkip = async () => {
    if (micActive) {
      await stopCapture();
    }
    setIsRecording(false);
    if (currentQuestion) {
      onUpdateQuestion(currentQuestion.id, { skipped: true });
    }
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
      setElapsed(0);
    }
  };

  const handleBackExit = async () => {
    if (micActive) {
      await stopCapture();
    }
    onBack();
  };

  const handleAddCustom = () => {
    if (!customText.trim()) return;
    onAddQuestion({
      id: `qa-custom-${Date.now()}`,
      slideIndex: 0,
      slideTitle: 'Pertanyaan Tambahan',
      question: customText.trim(),
      tip: 'Jawab 30–60 detik dengan struktur poin utama -> contoh -> kesimpulan.',
    });
    setCustomText('');
    setShowCustomForm(false);
    setCurrentIdx(questions.length);
  };

  const upcomingQuestions = questions.filter((_, idx) => idx !== currentIdx);
  const answeredCount = questions.filter((q) => q.answeredSeconds).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Sub-header */}
      <div className="view-sub-header" style={{ marginBottom: 4 }}>
        <div className="view-sub-header-left">
          <button
            type="button"
            className="back-btn"
            onClick={() => void handleBackExit()}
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
              Latihan tanya jawab
            </h1>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              Pertanyaan {currentIdx + 1} dari {questions.length} • disusun dari
              slide kamu
            </p>
          </div>
        </div>

        <span className="pill pill-emerald">
          {answeredCount}/{questions.length} terjawab
        </span>
      </div>

      <div className="web-grid-equal">
        {/* Left: Active Question Card + Dark Recording Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {currentQuestion && (
            <div
              className="surface-card"
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div>
                <span className="pill pill-neutral">
                  Dari slide {currentQuestion.slideIndex + 1} •{' '}
                  {currentQuestion.slideTitle}
                </span>
              </div>

              <h2
                style={{
                  margin: 0,
                  fontSize: 19,
                  fontWeight: 800,
                  lineHeight: 1.35,
                  color: 'var(--text-primary)',
                }}
              >
                "{currentQuestion.question}"
              </h2>

              <div
                style={{
                  padding: '11px 13px',
                  borderRadius: 12,
                  background: 'var(--violet-soft)',
                  border: '1px solid var(--violet-border)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  color: '#432B8A',
                  fontSize: 12,
                  lineHeight: 1.45,
                  fontWeight: 500,
                }}
              >
                <Sparkles size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{currentQuestion.tip}</span>
              </div>
            </div>
          )}

          {/* Dark Recording Card */}
          <div
            className="dark-hero-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '28px 20px',
              gap: 14,
              textAlign: 'center',
            }}
          >
            <WaveformBars
              levels={
                isRecording
                  ? levels
                  : [
                      0.2, 0.35, 0.55, 0.3, 0.7, 0.45, 0.85, 0.6, 0.9, 0.5,
                      0.75, 0.4, 0.6, 0.35, 0.25,
                    ]
              }
              maxHeight={34}
              barWidth={4}
              gap={4}
            />

            <div
              className="tabular-nums"
              style={{
                fontSize: 36,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#FFFFFF',
              }}
            >
              {formatMMSS(elapsed)}
            </div>

            {isRecording ? (
              <button
                type="button"
                onClick={() => void stopAnswering(false)}
                aria-label="Berhenti menjawab"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  border: 'none',
                  background: 'var(--coral)',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 8px 22px rgba(239, 68, 68, 0.4)',
                }}
              >
                <Square size={20} fill="currentColor" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startAnswering()}
                aria-label="Mulai menjawab"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  border: 'none',
                  background: 'var(--emerald)',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 8px 22px rgba(16, 185, 129, 0.35)',
                }}
              >
                <Mic size={22} />
              </button>
            )}

            <div
              style={{
                fontSize: 12,
                color: 'var(--text-on-dark-muted)',
                fontWeight: 500,
              }}
            >
              {isRecording
                ? 'Sedang menjawab • tidak ada interupsi'
                : currentQuestion?.answeredSeconds
                  ? `Terakhir dijawab dalam ${formatMMSS(
                      currentQuestion.answeredSeconds
                    )} • klik mikrofon untuk ulangi`
                  : 'Tekan mikrofon untuk mulai menjawab'}
            </div>
          </div>

          {/* Answered playback / feedback if available */}
          {currentQuestion?.answeredSeconds && !isRecording && (
            <div
              className="surface-card"
              style={{
                padding: '12px 14px',
                background: 'var(--emerald-soft)',
                borderColor: 'var(--emerald-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  fontWeight: 700,
                  color: 'var(--emerald-dark)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={16} />
                  Jawaban tersimpan ({formatMMSS(currentQuestion.answeredSeconds)})
                </span>
                <span>
                  {currentQuestion.answeredSeconds >= 25 &&
                  currentQuestion.answeredSeconds <= 65
                    ? 'Durasi pas (30–60 dtk)'
                    : currentQuestion.answeredSeconds < 25
                      ? 'Coba perluas sedikit'
                      : 'Coba lebih ringkas'}
                </span>
              </div>
              {currentQuestion.answerAudioUrl && (
                <audio
                  controls
                  src={currentQuestion.answerAudioUrl}
                  style={{ width: '100%', height: 32 }}
                />
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn-outline"
              style={{ flex: 1 }}
              onClick={() => void handleSkip()}
            >
              Lewati
            </button>
            <button
              type="button"
              className="btn-primary-dark"
              style={{ flex: 1.5 }}
              onClick={() => {
                if (isRecording) {
                  void stopAnswering(true);
                } else if (currentIdx < questions.length - 1) {
                  setCurrentIdx((prev) => prev + 1);
                  setElapsed(0);
                } else {
                  onBack();
                }
              }}
            >
              {isRecording
                ? 'Selesai menjawab'
                : currentIdx < questions.length - 1
                  ? 'Pertanyaan berikutnya'
                  : 'Selesai & kembali'}
            </button>
          </div>
        </div>

        {/* Right: Pertanyaan Berikutnya Queue + Tambah Pertanyaan */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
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
              Pertanyaan berikutnya
            </h3>
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              style={{
                border: 'none',
                background: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                borderRadius: 99,
                padding: '6px 11px',
                fontSize: 12,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Plus size={14} />
              <span>Tambah</span>
            </button>
          </div>

          {showCustomForm && (
            <div
              style={{
                display: 'flex',
                gap: 8,
                padding: 10,
                borderRadius: 12,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <input
                className="text-input"
                style={{ padding: '9px 11px', fontSize: 13 }}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Tulis pertanyaan prediksi dosen..."
              />
              <button
                type="button"
                className="btn-primary-dark"
                style={{ padding: '9px 14px', fontSize: 13 }}
                onClick={handleAddCustom}
              >
                Simpan
              </button>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcomingQuestions.map((q) => {
              const realIdx = questions.findIndex((item) => item.id === q.id);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(realIdx);
                    setElapsed(0);
                    setIsRecording(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 13px',
                    borderRadius: 14,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-subtle)',
                    textAlign: 'left',
                    width: '100%',
                  }}
                >
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      background: q.answeredSeconds
                        ? 'var(--emerald-soft)'
                        : '#FFFFFF',
                      border: '1px solid var(--border-subtle)',
                      color: q.answeredSeconds
                        ? 'var(--emerald-dark)'
                        : 'var(--text-secondary)',
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {realIdx + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        lineHeight: 1.4,
                      }}
                    >
                      {q.question}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--text-muted)',
                        marginTop: 2,
                      }}
                    >
                      Slide {q.slideIndex + 1} • {q.slideTitle}
                      {q.answeredSeconds
                        ? ` • Dijawab (${formatMMSS(q.answeredSeconds)})`
                        : q.skipped
                          ? ' • Dilewati'
                          : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
