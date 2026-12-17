import type {
  PracticePlanItem,
  PracticeSession,
  PresentationDeck,
  QAQuestion,
} from '../types';

export const DEFAULT_USER_NAME = 'Raka';

export const INITIAL_DECKS: PresentationDeck[] = [
  {
    id: 'deck-apsi',
    title: 'Tugas Besar APSI',
    fileName: 'TugasBesar_APSI.pptx',
    fileType: 'PPTX',
    fileSizeLabel: '8,4 MB',
    audience: 'dosen + kelas',
    scheduleLabel: 'Besok • 09.00',
    totalDurationMinutes: 15,
    readinessScore: 72,
    weakSlideIndices: [1, 6],
    updatedAt: '2026-12-17T09:00:00+07:00',
    slides: [
      {
        id: 's1',
        index: 0,
        title: 'Pembuka & Judul',
        targetSeconds: 90,
        keyPoints: [
          'Perkenalan tim & topik proyek',
          'Tujuan utama sistem LatihPresentasi',
          'Ringkasan agenda presentasi',
        ],
      },
      {
        id: 's2',
        index: 1,
        title: 'Latar belakang',
        targetSeconds: 90,
        keyPoints: [
          'Mahasiswa sering kehabisan waktu saat presentasi',
          'Sulit menyadari kata pengisi seperti "eee"',
          'Belum ada latihan privat tanpa rasa canggung',
        ],
      },
      {
        id: 's3',
        index: 2,
        title: 'Metodologi',
        targetSeconds: 90,
        keyPoints: [
          'Metode wawancara 2 responden',
          'Alur design thinking 5 tahap',
          'Alat bantu: FigJam & Vercel',
        ],
      },
      {
        id: 's4',
        index: 3,
        title: 'Hasil',
        targetSeconds: 90,
        keyPoints: [
          'Temuan utama kebutuhan pengatur tempo slide',
          'Preferensi umpan balik setelah sesi selesai',
          'Kebutuhan simulasi tanya jawab audiens',
        ],
      },
      {
        id: 's5',
        index: 4,
        title: 'Arsitektur Sistem',
        targetSeconds: 90,
        keyPoints: [
          'Pemrosesan audio lokal di perangkat',
          'Ekstraksi poin kunci slide otomatis',
          'Penyimpanan privat tanpa unggah ke server publik',
        ],
      },
      {
        id: 's6',
        index: 5,
        title: 'Alur Pengguna',
        targetSeconds: 90,
        keyPoints: [
          'Unggah deck PDF atau PPTX',
          'Latihan slide dengan timer & indikator suara',
          'Tinjau laporan & lanjut tanya jawab',
        ],
      },
      {
        id: 's7',
        index: 6,
        title: 'Desain Antarmuka',
        targetSeconds: 90,
        keyPoints: [
          'Kartu kesiapan di Beranda untuk motivasi cepat',
          'Mode fokus tanpa interupsi saat berbicara',
          'Grafik durasi per slide pada halaman Laporan',
        ],
      },
      {
        id: 's8',
        index: 7,
        title: 'Keamanan & Privasi',
        targetSeconds: 90,
        keyPoints: [
          'Rekaman tersimpan hanya di perangkat pengguna',
          'Tombol hapus satu klik kapan saja',
          'Enkripsi metadata slide lokal',
        ],
      },
      {
        id: 's9',
        index: 8,
        title: 'Rencana Evaluasi',
        targetSeconds: 90,
        keyPoints: [
          'Uji coba usability testing ke 5 mahasiswa',
          'Metrik ketepatan waktu & penurunan kata pengisi',
          'Iterasi berdasarkan catatan dosen pembimbing',
        ],
      },
      {
        id: 's10',
        index: 9,
        title: 'Penutup & Kesimpulan',
        targetSeconds: 90,
        keyPoints: [
          'Ringkasan nilai tambah solusi',
          'Kesiapan menuju sesi tanya jawab',
          'Ucapan terima kasih',
        ],
      },
    ],
  },
];

export const INITIAL_SESSIONS: PracticeSession[] = [
  {
    id: 'session-4',
    sessionNumber: 4,
    deckId: 'deck-apsi',
    deckTitle: 'Tugas Besar APSI',
    createdAt: '2026-12-17T15:10:00+07:00',
    totalActualSeconds: 860, // 14:20
    totalTargetSeconds: 900, // 15:00
    wpm: 156,
    fillerBreakdown: { eee: 6, jadi: 3 },
    totalFillers: 9,
    hasRecording: true,
    audioDurationSeconds: 840, // 14 mnt
    insightText:
      'Slide 2 • Latar belakang 2:30, molor 1 menit. "eee" paling sering muncul saat pindah slide. Ringkas jadi 3 poin lalu ulangi.',
    slideResults: [
      {
        slideIndex: 0,
        slideTitle: 'Pembuka & Judul',
        actualSeconds: 78,
        targetSeconds: 90,
        coveredPoints: [0, 1, 2],
        fillerCounts: { eee: 0, jadi: 0 },
        wordCount: 195,
      },
      {
        slideIndex: 1,
        slideTitle: 'Latar belakang',
        actualSeconds: 150, // 2:30!
        targetSeconds: 90,
        coveredPoints: [0, 1],
        fillerCounts: { eee: 3, jadi: 1 },
        wordCount: 380,
      },
      {
        slideIndex: 2,
        slideTitle: 'Metodologi',
        actualSeconds: 88,
        targetSeconds: 90,
        coveredPoints: [0, 1, 2],
        fillerCounts: { eee: 1, jadi: 0 },
        wordCount: 225,
      },
      {
        slideIndex: 3,
        slideTitle: 'Hasil',
        actualSeconds: 84,
        targetSeconds: 90,
        coveredPoints: [0, 1, 2],
        fillerCounts: { eee: 0, jadi: 1 },
        wordCount: 218,
      },
      {
        slideIndex: 4,
        slideTitle: 'Arsitektur Sistem',
        actualSeconds: 76,
        targetSeconds: 90,
        coveredPoints: [0, 1, 2],
        fillerCounts: { eee: 1, jadi: 0 },
        wordCount: 198,
      },
      {
        slideIndex: 5,
        slideTitle: 'Alur Pengguna',
        actualSeconds: 82,
        targetSeconds: 90,
        coveredPoints: [0, 1, 2],
        fillerCounts: { eee: 0, jadi: 0 },
        wordCount: 210,
      },
      {
        slideIndex: 6,
        slideTitle: 'Desain Antarmuka',
        actualSeconds: 96,
        targetSeconds: 90,
        coveredPoints: [0, 1],
        fillerCounts: { eee: 1, jadi: 1 },
        wordCount: 255,
      },
      {
        slideIndex: 7,
        slideTitle: 'Keamanan & Privasi',
        actualSeconds: 74,
        targetSeconds: 90,
        coveredPoints: [0, 1, 2],
        fillerCounts: { eee: 0, jadi: 0 },
        wordCount: 192,
      },
      {
        slideIndex: 8,
        slideTitle: 'Rencana Evaluasi',
        actualSeconds: 72,
        targetSeconds: 90,
        coveredPoints: [0, 1, 2],
        fillerCounts: { eee: 0, jadi: 0 },
        wordCount: 185,
      },
      {
        slideIndex: 9,
        slideTitle: 'Penutup & Kesimpulan',
        actualSeconds: 60,
        targetSeconds: 90,
        coveredPoints: [0, 1, 2],
        fillerCounts: { eee: 0, jadi: 0 },
        wordCount: 178,
      },
    ],
  },
];

export const INITIAL_QA_QUESTIONS: QAQuestion[] = [
  {
    id: 'qa-1',
    slideIndex: 2,
    slideTitle: 'Metodologi',
    question:
      'Kenapa hanya mewawancarai 2 responden? Apakah itu cukup mewakili pengguna?',
    tip: 'Jawab 30–60 detik: akui batasannya, lalu sebutkan rencana usability testing.',
  },
  {
    id: 'qa-2',
    slideIndex: 5,
    slideTitle: 'Alur Pengguna',
    question: 'Apa beda aplikasimu dengan merekam di HP?',
    tip: 'Tekankan pelacakan durasi per slide, deteksi kata pengisi otomatis, dan simulasi tanya jawab dari isi slide.',
  },
  {
    id: 'qa-3',
    slideIndex: 7,
    slideTitle: 'Keamanan & Privasi',
    question: 'Bagaimana data suara pengguna dijaga?',
    tip: 'Jelaskan bahwa pemrosesan dilakukan secara lokal di perangkat dan rekaman bisa dihapus kapan saja.',
  },
];

export const INITIAL_PLAN: PracticePlanItem[] = [
  {
    id: 'plan-1',
    title: 'Ulangi slide 2 • Latar belakang',
    subtitle: 'Kemarin molor 1 menit dari target',
    type: 'repeat_slide',
    targetSlideIndex: 1,
    completed: false,
    accent: 'amber',
  },
  {
    id: 'plan-2',
    title: 'Latihan 3 pertanyaan audiens',
    subtitle: 'Disusun dari isi slide kamu',
    type: 'qa',
    completed: false,
    accent: 'violet',
  },
];
