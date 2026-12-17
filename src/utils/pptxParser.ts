import JSZip from 'jszip';
import type { SlideItem } from '../types';

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function extractTextRunsFromSlideXml(xml: string): string[] {
  // Extract paragraph blocks (<a:p>...</a:p>) and join text runs (<a:t>...</a:t>) inside each
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<a:p\b[^>]*>[\s\S]*?<\/a:p>/g) ?? [];

  for (const p of pMatches) {
    const tMatches = p.match(/<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g) ?? [];
    const combined = tMatches
      .map((tag) => tag.replace(/<\/?a:t[^>]*>/g, ''))
      .map(decodeXmlEntities)
      .join('')
      .trim();
    if (combined.length > 0) {
      paragraphs.push(combined);
    }
  }
  return paragraphs;
}

export async function parsePresentationFile(
  file: File,
  totalDurationMinutes: number
): Promise<{
  title: string;
  fileType: 'PPTX' | 'PDF';
  slides: SlideItem[];
}> {
  const lowerName = file.name.toLowerCase();
  const baseTitle = file.name
    .replace(/\.(pptx|pdf)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();

  if (lowerName.endsWith('.pptx')) {
    try {
      const zip = await JSZip.loadAsync(file);
      const slidePaths = Object.keys(zip.files)
        .filter((path) => /^ppt\/slides\/slide\d+\.xml$/i.test(path))
        .sort((a, b) => {
          const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
          const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
          return numA - numB;
        });

      if (slidePaths.length > 0) {
        const targetPerSlide = Math.max(
          30,
          Math.round((totalDurationMinutes * 60) / slidePaths.length)
        );
        const slides: SlideItem[] = [];

        for (let i = 0; i < slidePaths.length; i++) {
          const xml = await zip.files[slidePaths[i]].async('string');
          const lines = extractTextRunsFromSlideXml(xml);
          const title = lines[0]?.slice(0, 64) || `Slide ${i + 1}`;
          const rest = lines.slice(1).filter((l) => l.length > 2 && l !== title);
          const keyPoints =
            rest.length > 0
              ? rest.slice(0, 4).map((l) => (l.length > 80 ? `${l.slice(0, 77)}...` : l))
              : [`Jelaskan inti materi ${title}`, 'Hubungkan dengan tujuan presentasi'];

          slides.push({
            id: `slide-${Date.now()}-${i}`,
            index: i,
            title,
            targetSeconds: targetPerSlide,
            keyPoints,
          });
        }

        return {
          title: baseTitle || 'Presentasi Baru',
          fileType: 'PPTX',
          slides,
        };
      }
    } catch {
      // Fallback below if zip parsing fails
    }
  }

  // PDF page estimation by scanning /Type /Page tokens in raw bytes
  let estimatedCount = 8;
  if (lowerName.endsWith('.pdf')) {
    try {
      const buffer = await file.arrayBuffer();
      const text = new TextDecoder('latin1').decode(buffer);
      const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
      if (matches && matches.length > 0) {
        estimatedCount = Math.min(30, Math.max(3, matches.length));
      }
    } catch {
      estimatedCount = 8;
    }
  }

  const targetPerSlide = Math.max(
    30,
    Math.round((totalDurationMinutes * 60) / estimatedCount)
  );
  const defaultTitles = [
    'Pembuka & Judul',
    'Latar Belakang',
    'Rumusan Masalah',
    'Metodologi',
    'Implementasi & Hasil',
    'Evaluasi',
    'Kesimpulan',
    'Penutup',
  ];

  const slides: SlideItem[] = Array.from({ length: estimatedCount }, (_, i) => {
    const fallbackTitle = defaultTitles[i] ?? `Bagian ${i + 1}`;
    return {
      id: `slide-${Date.now()}-${i}`,
      index: i,
      title: fallbackTitle,
      targetSeconds: targetPerSlide,
      keyPoints: [
        `Poin utama ${fallbackTitle}`,
        'Bukti atau contoh pendukung',
        'Transisi ke slide berikutnya',
      ],
    };
  });

  return {
    title: baseTitle || 'Presentasi Baru',
    fileType: lowerName.endsWith('.pdf') ? 'PDF' : 'PPTX',
    slides,
  };
}
