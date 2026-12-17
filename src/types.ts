export type ViewId = 'home' | 'upload' | 'practice' | 'report' | 'qa';

export interface SlideItem {
  id: string;
  index: number;
  title: string;
  targetSeconds: number;
  keyPoints: string[];
}

export interface PresentationDeck {
  id: string;
  title: string;
  fileName: string;
  fileType: 'PPTX' | 'PDF' | 'MANUAL';
  fileSizeLabel: string;
  audience: string;
  scheduleLabel: string;
  totalDurationMinutes: number;
  slides: SlideItem[];
  readinessScore: number;
  weakSlideIndices: number[];
  updatedAt: string;
}

export interface SlideTimingResult {
  slideIndex: number;
  slideTitle: string;
  actualSeconds: number;
  targetSeconds: number;
  coveredPoints: number[];
  fillerCounts: Record<string, number>;
  wordCount: number;
}

export interface PracticeSession {
  id: string;
  sessionNumber: number;
  deckId: string;
  deckTitle: string;
  createdAt: string;
  totalActualSeconds: number;
  totalTargetSeconds: number;
  wpm: number;
  fillerBreakdown: Record<string, number>;
  totalFillers: number;
  slideResults: SlideTimingResult[];
  insightText: string;
  audioUrl?: string;
  audioDurationSeconds?: number;
  hasRecording: boolean;
  transcriptSnippet?: string;
}

export interface QAQuestion {
  id: string;
  slideIndex: number;
  slideTitle: string;
  question: string;
  tip: string;
  answeredSeconds?: number;
  answerTranscript?: string;
  answerAudioUrl?: string;
  skipped?: boolean;
}

export interface PracticePlanItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'repeat_slide' | 'qa';
  targetSlideIndex?: number;
  completed: boolean;
  accent: 'amber' | 'violet';
}
