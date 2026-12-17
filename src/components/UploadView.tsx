import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Lock,
  Plus,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { PresentationDeck, SlideItem } from '../types';
import {
  formatCompactMMSS,
  formatFileSize,
} from '../utils/formatters';
import { parsePresentationFile } from '../utils/pptxParser';

interface UploadViewProps {
  existingDeck: PresentationDeck;
  onBack: () => void;
  onCreateDeckAndStart: (deck: PresentationDeck, startImmediately: boolean) => void;
}

const DURATION_OPTIONS = [5, 10, 15, 20];

export function UploadView({
  existingDeck,
  onBack,
  onCreateDeckAndStart,
}: UploadViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [fileName, setFileName] = useState(existingDeck.fileName);
  const [fileType, setFileType] = useState<'PPTX' | 'PDF'>(
    existingDeck.fileType === 'PDF' ? 'PDF' : 'PPTX'
  );
  const [fileSizeLabel, setFileSizeLabel] = useState(existingDeck.fileSizeLabel);
  const [title, setTitle] = useState(existingDeck.title);
  const [audience, setAudience] = useState(existingDeck.audience);
  const [scheduleLabel, setScheduleLabel] = useState(existingDeck.scheduleLabel);
  const [durationMinutes, setDurationMinutes] = useState<number>(
    existingDeck.totalDurationMinutes || 15
  );
  const [slides, setSlides] = useState<SlideItem[]>(existingDeck.slides);
  const [showSlideEditor, setShowSlideEditor] = useState(false);

  const [hasNewUpload, setHasNewUpload] = useState(false);

  const targetPerSlideSeconds = Math.max(
    15,
    Math.round((durationMinutes * 60) / Math.max(1, slides.length))
  );

  const handleFileSelected = async (file: File) => {
    setErrorMsg(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pptx') && !lower.endsWith('.pdf')) {
      setErrorMsg('Format file harus PDF atau PPTX.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setErrorMsg('Ukuran file melebihi batas maksimal 50 MB.');
      return;
    }

    setParsing(true);
    try {
      const parsed = await parsePresentationFile(file, durationMinutes);
      setFileName(file.name);
      setFileType(parsed.fileType);
      setFileSizeLabel(formatFileSize(file.size));
      setTitle(parsed.title);
      setSlides(parsed.slides);
      setHasNewUpload(true);
      setShowSlideEditor(true);
    } catch {
      setErrorMsg('Gagal membaca file. Silakan coba lagi atau edit slide manual.');
    } finally {
      setParsing(false);
    }
  };

  const handleDurationChange = (mins: number) => {
    setDurationMinutes(mins);
    const perSlide = Math.max(15, Math.round((mins * 60) / Math.max(1, slides.length)));
    setSlides((prev) => prev.map((s) => ({ ...s, targetSeconds: perSlide })));
  };

  const handleUpdateSlideTitle = (idx: number, nextTitle: string) => {
    setSlides((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, title: nextTitle } : s))
    );
  };

  const handleUpdateSlideDuration = (idx: number, nextSec: number) => {
    setSlides((prev) =>
      prev.map((s, i) =>
        i === idx ? { ...s, targetSeconds: Math.max(15, nextSec) } : s
      )
    );
  };

  const handleAddSlide = () => {
    setSlides((prev) => [
      ...prev,
      {
        id: `slide-${Date.now()}`,
        index: prev.length,
        title: `Slide ${prev.length + 1}`,
        targetSeconds: targetPerSlideSeconds,
        keyPoints: ['Poin utama slide', 'Contoh pendukung'],
      },
    ]);
  };

  const handleRemoveSlide = (idx: number) => {
    if (slides.length <= 2) return;
    setSlides((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((s, newIdx) => ({ ...s, index: newIdx }))
    );
  };

  const buildDeck = (): PresentationDeck => {
    const cleanTitle = title.trim() || 'Presentasi Tanpa Judul';
    const isSameDeck = !hasNewUpload && cleanTitle === existingDeck.title;
    return {
      id: isSameDeck ? existingDeck.id : `deck-${Date.now()}`,
      title: cleanTitle,
      fileName,
      fileType,
      fileSizeLabel,
      audience: audience.trim() || 'audiens',
      scheduleLabel: scheduleLabel.trim() || 'Segera',
      totalDurationMinutes: durationMinutes,
      slides: slides.map((s, idx) => ({ ...s, index: idx })),
      readinessScore: isSameDeck ? existingDeck.readinessScore : 68,
      weakSlideIndices: isSameDeck ? existingDeck.weakSlideIndices : [],
      updatedAt: new Date().toISOString(),
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Sub-header */}
      <div className="view-sub-header">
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
              Siapkan presentasi
            </h1>
            <p
              style={{
                margin: '2px 0 0',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              Langkah 1 dari 2
            </p>
          </div>
        </div>
      </div>

      <div className="web-grid-equal">
        {/* Left: Upload Dropzone & Uploaded File Card */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              lineHeight: 1.25,
            }}
          >
            Masukkan file yang ingin Anda presentasikan
          </h2>

          <div
            className={`dropzone-box ${isDragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileSelected(file);
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pptx,.pdf"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileSelected(file);
              }}
            />

            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                background: 'var(--emerald-soft)',
                color: 'var(--emerald-dark)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
              }}
            >
              <UploadCloud size={22} />
            </div>

            <div
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: 'var(--text-primary)',
              }}
            >
              {parsing ? 'Membaca isi slide...' : 'Pilih file atau seret ke sini'}
            </div>
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                marginTop: 4,
                marginBottom: 14,
              }}
            >
              PDF atau PPTX • maks. 50 MB
            </div>

            <button
              type="button"
              className="btn-primary-dark"
              style={{ padding: '10px 18px', fontSize: 13 }}
              onClick={() => fileInputRef.current?.click()}
              disabled={parsing}
            >
              Pilih file
            </button>
          </div>

          {errorMsg && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                background: 'var(--coral-soft)',
                color: 'var(--coral)',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Uploaded File Card */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '12px 14px',
              borderRadius: 14,
              border: '1px solid var(--border-subtle)',
              background: 'var(--bg-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <span
                style={{
                  padding: '6px 9px',
                  borderRadius: 9,
                  background: '#FEF3C7',
                  color: '#B45309',
                  fontSize: 11,
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {fileType}
              </span>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {fileName}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {slides.length} slide • {fileSizeLabel} • terunggah
                </div>
              </div>
            </div>
            <CheckCircle2
              size={20}
              style={{ color: 'var(--emerald)', flexShrink: 0 }}
            />
          </div>

          {/* Privacy Guarantee */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 9,
              fontSize: 12,
              color: 'var(--text-secondary)',
              lineHeight: 1.45,
            }}
          >
            <Lock size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              File hanya dipakai untuk latihan dan bisa dihapus kapan saja.
            </span>
          </div>
        </div>

        {/* Right: Title, Duration, Slide Targets & CTA */}
        <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label
              htmlFor="deck-title-input"
              style={{
                display: 'block',
                fontSize: 13,
                fontWeight: 700,
                color: 'var(--text-secondary)',
                marginBottom: 7,
              }}
            >
              Judul presentasi
            </label>
            <input
              id="deck-title-input"
              className="text-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Tugas Besar APSI"
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
            }}
          >
            <div>
              <label
                htmlFor="deck-schedule-input"
                style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 6,
                }}
              >
                Jadwal tampil
              </label>
              <input
                id="deck-schedule-input"
                className="text-input"
                style={{ padding: '10px 12px', fontSize: 13 }}
                value={scheduleLabel}
                onChange={(e) => setScheduleLabel(e.target.value)}
                placeholder="Besok • 09.00"
              />
            </div>
            <div>
              <label
                htmlFor="deck-audience-input"
                style={{
                  display: 'block',
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 6,
                }}
              >
                Audiens
              </label>
              <input
                id="deck-audience-input"
                className="text-input"
                style={{ padding: '10px 12px', fontSize: 13 }}
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="dosen + kelas"
              />
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: 'var(--text-secondary)',
                marginBottom: 8,
              }}
            >
              Durasi presentasi
            </div>
            <div className="duration-grid">
              {DURATION_OPTIONS.map((mnt) => (
                <button
                  key={mnt}
                  type="button"
                  className={`duration-pill ${
                    durationMinutes === mnt ? 'active' : ''
                  }`}
                  onClick={() => handleDurationChange(mnt)}
                >
                  {mnt} mnt
                </button>
              ))}
            </div>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              Target otomatis ={' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {formatCompactMMSS(targetPerSlideSeconds)} per slide
              </strong>{' '}
              • bisa diubah per slide
            </p>
          </div>

          {/* Collapsible / Toggleable Per-Slide Editor */}
          <div>
            <button
              type="button"
              className="btn-outline"
              style={{ width: '100%', padding: '10px 14px', fontSize: 13 }}
              onClick={() => setShowSlideEditor((v) => !v)}
            >
              <FileText size={15} />
              <span>
                {showSlideEditor
                  ? 'Sembunyikan rincian slide'
                  : `Atur judul & waktu per slide (${slides.length} slide)`}
              </span>
            </button>

            {showSlideEditor && (
              <div
                style={{
                  marginTop: 12,
                  maxHeight: 260,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  paddingRight: 4,
                }}
              >
                {slides.map((s, idx) => (
                  <div
                    key={s.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: 8,
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span
                      style={{
                        width: 24,
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        textAlign: 'center',
                      }}
                    >
                      {idx + 1}
                    </span>
                    <input
                      className="text-input"
                      style={{ padding: '7px 10px', fontSize: 13 }}
                      value={s.title}
                      onChange={(e) => handleUpdateSlideTitle(idx, e.target.value)}
                    />
                    <input
                      type="number"
                      min={15}
                      max={600}
                      step={15}
                      aria-label={`Target detik slide ${idx + 1}`}
                      className="text-input tabular-nums"
                      style={{ width: 74, padding: '7px 8px', fontSize: 13 }}
                      value={s.targetSeconds}
                      onChange={(e) =>
                        handleUpdateSlideDuration(idx, Number(e.target.value))
                      }
                    />
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>dtk</span>
                    {slides.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSlide(idx)}
                        aria-label={`Hapus slide ${idx + 1}`}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--text-muted)',
                          padding: 4,
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleAddSlide}
                  style={{
                    border: '1px dashed var(--border-strong)',
                    background: 'transparent',
                    borderRadius: 10,
                    padding: '8px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Plus size={14} /> Tambah slide
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn-primary-dark"
            style={{ width: '100%', padding: '15px 22px', fontSize: 15 }}
            onClick={() => onCreateDeckAndStart(buildDeck(), true)}
          >
            <span>Lanjut ke latihan</span>
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
