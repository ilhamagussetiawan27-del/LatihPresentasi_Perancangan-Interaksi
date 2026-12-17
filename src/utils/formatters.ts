import type {
  PresentationDeck,
  QAQuestion,
  SlideItem,
  SlideTimingResult,
} from '../types';

export function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCompactMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1).replace('.', ',')} MB`;
}

export function getIndonesianGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export function formatIndonesianDate(date = new Date()): string {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]}`;
}

const FILLER_PATTERNS: Array<{ key: string; regex: RegExp }> = [
  { key: 'eee', regex: /\b(e+|ee+|eee+|eh+|emm+|em+)\b/gi },
  { key: 'jadi', regex: /\bjadi\b/gi },
  { key: 'anu', regex: /\banu\b/gi },
  { key: 'kayak', regex: /\bkayak\b/gi },
];

export function detectIndonesianFillers(text: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { key, regex } of FILLER_PATTERNS) {
    const matches = text.match(regex);
    if (matches && matches.length > 0) {
      counts[key] = matches.length;
    }
  }
  return counts;
}

export function getTempoAssessment(wpm: number): {
  label: string;
  tone: 'emerald' | 'amber' | 'neutral';
} {
  if (wpm === 0) return { label: 'Belum terukur', tone: 'neutral' };
  if (wpm < 110) return { label: 'Agak lambat', tone: 'amber' };
  if (wpm <= 145) return { label: 'Tempo ideal', tone: 'emerald' };
  if (wpm <= 170) return { label: 'Agak cepat', tone: 'amber' };
  return { label: 'Terlalu cepat', tone: 'amber' };
}

export function generateSessionInsight(
  slideResults: SlideTimingResult[],
  fillerBreakdown: Record<string, number>,
  wpm: number
): string {
  const sortedByOvertime = [...slideResults].sort(
    (a, b) => b.actualSeconds - b.targetSeconds - (a.actualSeconds - a.targetSeconds)
  );
  const worstSlide = sortedByOvertime[0];

  const topFillerEntry = Object.entries(fillerBreakdown).sort((a, b) => b[1] - a[1])[0];

  const parts: string[] = [];

  if (worstSlide && worstSlide.actualSeconds > worstSlide.targetSeconds + 10) {
    const diffSec = worstSlide.actualSeconds - worstSlide.targetSeconds;
    const diffLabel =
      diffSec >= 60 ? `${Math.round(diffSec / 60)} menit` : `${diffSec} detik`;
    parts.push(
      `Slide ${worstSlide.slideIndex + 1} • ${worstSlide.slideTitle} ${formatCompactMMSS(
        worstSlide.actualSeconds
      )}, molor ${diffLabel}.`
    );
  } else {
    parts.push('Semua slide terjaga mendekati target waktu per slide.');
  }

  if (topFillerEntry && topFillerEntry[1] > 0) {
    parts.push(
      `"${topFillerEntry[0]}" muncul ${topFillerEntry[1]}x, paling sering saat transisi antar poin.`
    );
  } else if (wpm > 150) {
    parts.push('Tempo bicara sedikit cepat; beri jeda 1 detik setiap berganti slide.');
  }

  if (worstSlide && worstSlide.actualSeconds > worstSlide.targetSeconds + 10) {
    parts.push('Ringkas jadi 3 poin lalu ulangi.');
  } else {
    parts.push('Pertahankan ritme ini saat presentasi.');
  }

  return parts.join(' ');
}

export function computeReadinessScore(
  slideResults: SlideTimingResult[],
  totalFillers: number,
  wpm: number
): number {
  if (slideResults.length === 0) return 50;

  let timingScore = 0;
  for (const r of slideResults) {
    const ratio = r.actualSeconds / Math.max(1, r.targetSeconds);
    if (ratio >= 0.7 && ratio <= 1.15) {
      timingScore += 1;
    } else if (ratio >= 0.45 && ratio <= 1.35) {
      timingScore += 0.65;
    } else {
      timingScore += 0.35;
    }
  }
  const avgTiming = (timingScore / slideResults.length) * 65;

  const fillerPenalty = Math.min(20, totalFillers * 1.8);
  const fillerScore = 20 - fillerPenalty;

  const tempoScore = wpm >= 110 && wpm <= 150 ? 15 : wpm > 0 ? 10 : 8;

  return Math.max(35, Math.min(98, Math.round(avgTiming + fillerScore + tempoScore)));
}

export function generateQAFromDeck(deck: PresentationDeck): QAQuestion[] {
  const candidates = deck.slides.filter(
    (s) => s.index > 0 && s.index < deck.slides.length - 1
  );
  const picked: SlideItem[] =
    candidates.length >= 3
      ? [
          candidates[Math.min(1, candidates.length - 1)],
          candidates[Math.floor(candidates.length / 2)],
          candidates[candidates.length - 1],
        ]
      : deck.slides.slice(0, 3);

  return picked.map((slide, idx) => {
    const lower = slide.title.toLowerCase();
    if (lower.includes('metod')) {
      return {
        id: `qa-${deck.id}-${idx}`,
        slideIndex: slide.index,
        slideTitle: slide.title,
        question: `Mengapa pendekatan pada bagian "${slide.title}" dipilih dibanding metode lain?`,
        tip: 'Jawab 30–60 detik: jelaskan alasan praktis, batasan yang ada, dan rencana validasi berikutnya.',
      };
    }
    if (lower.includes('latar') || lower.includes('masalah')) {
      return {
        id: `qa-${deck.id}-${idx}`,
        slideIndex: slide.index,
        slideTitle: slide.title,
        question: `Seberapa mendesak masalah pada slide "${slide.title}" bagi pengguna nyata?`,
        tip: 'Sertakan bukti atau observasi konkret dari poin kunci pertama kamu dalam 45 detik.',
      };
    }
    if (lower.includes('keamanan') || lower.includes('privasi') || lower.includes('data')) {
      return {
        id: `qa-${deck.id}-${idx}`,
        slideIndex: slide.index,
        slideTitle: slide.title,
        question: 'Bagaimana data dan privasi pengguna dipastikan aman saat sistem berjalan?',
        tip: 'Jelaskan penyimpanan lokal, kontrol hapus oleh pengguna, dan batasan akses data.',
      };
    }
    return {
      id: `qa-${deck.id}-${idx}`,
      slideIndex: slide.index,
      slideTitle: slide.title,
      question: `Apa dampak utama dari poin "${slide.keyPoints[0] ?? slide.title}" terhadap keberhasilan proyek ini?`,
      tip: 'Jawab 30–60 detik: fokus pada manfaat terukur bagi audiens atau pengguna akhir.',
    };
  });
}
