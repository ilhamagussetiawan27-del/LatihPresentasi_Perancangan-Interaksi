import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { BerandaView } from './components/BerandaView';
import { LaporanView } from './components/LaporanView';
import { LatihanView } from './components/LatihanView';
import { TanyaJawabView } from './components/TanyaJawabView';
import { UploadView } from './components/UploadView';
import {
  DEFAULT_USER_NAME,
  INITIAL_DECKS,
  INITIAL_PLAN,
  INITIAL_QA_QUESTIONS,
  INITIAL_SESSIONS,
} from './data/seedData';
import type {
  PracticePlanItem,
  PracticeSession,
  PresentationDeck,
  QAQuestion,
  ViewId,
} from './types';
import { computeReadinessScore, generateQAFromDeck } from './utils/formatters';

const STORAGE_KEY = 'latih_presentasi_state_v1';

interface PersistedState {
  userName: string;
  decks: PresentationDeck[];
  activeDeckId: string;
  sessions: PracticeSession[];
  planItems: PracticePlanItem[];
  qaByDeck: Record<string, QAQuestion[]>;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.decks && parsed.decks.length > 0) {
        return {
          userName: parsed.userName || DEFAULT_USER_NAME,
          decks: parsed.decks,
          activeDeckId: parsed.activeDeckId || parsed.decks[0].id,
          sessions: parsed.sessions || INITIAL_SESSIONS,
          planItems: parsed.planItems || INITIAL_PLAN,
          qaByDeck: parsed.qaByDeck || {
            'deck-apsi': INITIAL_QA_QUESTIONS,
          },
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return {
    userName: DEFAULT_USER_NAME,
    decks: INITIAL_DECKS,
    activeDeckId: INITIAL_DECKS[0].id,
    sessions: INITIAL_SESSIONS,
    planItems: INITIAL_PLAN,
    qaByDeck: {
      'deck-apsi': INITIAL_QA_QUESTIONS,
    },
  };
}

export function App() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [mobileFrameMode, setMobileFrameMode] = useState(false);

  const [practiceStartIndex, setPracticeStartIndex] = useState(0);
  const [practiceSingleSlide, setPracticeSingleSlide] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    state.sessions[0]?.id ?? ''
  );

  // Persist to localStorage (omitting transient blob URLs)
  useEffect(() => {
    try {
      const serializable: PersistedState = {
        ...state,
        sessions: state.sessions.map((s) => ({ ...s, audioUrl: undefined })),
        qaByDeck: Object.fromEntries(
          Object.entries(state.qaByDeck).map(([deckId, list]) => [
            deckId,
            list.map((q) => ({ ...q, answerAudioUrl: undefined })),
          ])
        ),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const activeDeck =
    state.decks.find((d) => d.id === state.activeDeckId) ?? state.decks[0];

  const activeQA =
    state.qaByDeck[activeDeck.id] ?? generateQAFromDeck(activeDeck);

  const handleEditName = () => {
    const next = window.prompt('Masukkan nama panggilan kamu:', state.userName);
    if (next && next.trim()) {
      setState((prev) => ({ ...prev, userName: next.trim() }));
    }
  };

  const handleStartPractice = (startSlideIndex = 0, singleSlideMode = false) => {
    setPracticeStartIndex(startSlideIndex);
    setPracticeSingleSlide(singleSlideMode);
    setActiveView('practice');
  };

  const handleCreateDeckAndStart = (
    newDeck: PresentationDeck,
    startImmediately: boolean
  ) => {
    const generatedQA = generateQAFromDeck(newDeck);
    setState((prev) => {
      const exists = prev.decks.some((d) => d.id === newDeck.id);
      const nextDecks = exists
        ? prev.decks.map((d) => (d.id === newDeck.id ? newDeck : d))
        : [newDeck, ...prev.decks];
      return {
        ...prev,
        decks: nextDecks,
        activeDeckId: newDeck.id,
        qaByDeck: {
          ...prev.qaByDeck,
          [newDeck.id]: prev.qaByDeck[newDeck.id] ?? generatedQA,
        },
        planItems: exists
          ? prev.planItems
          : [
              {
                id: `plan-${Date.now()}-1`,
                title: `Latih alur ${newDeck.slides.length} slide`,
                subtitle: `Target ${newDeck.totalDurationMinutes} menit untuk ${newDeck.audience}`,
                type: 'repeat_slide',
                targetSlideIndex: 0,
                completed: false,
                accent: 'amber',
              },
              {
                id: `plan-${Date.now()}-2`,
                title: `Latihan ${generatedQA.length} pertanyaan audiens`,
                subtitle: 'Disusun dari isi slide kamu',
                type: 'qa',
                completed: false,
                accent: 'violet',
              },
            ],
      };
    });

    if (startImmediately) {
      handleStartPractice(0, false);
    } else {
      setActiveView('home');
    }
  };

  const handleFinishSession = (session: PracticeSession) => {
    const nextReadiness = computeReadinessScore(
      session.slideResults,
      session.totalFillers,
      session.wpm
    );
    const weakIndices = session.slideResults
      .filter((r) => r.actualSeconds > r.targetSeconds + 15)
      .map((r) => r.slideIndex);

    setState((prev) => ({
      ...prev,
      sessions: [session, ...prev.sessions],
      decks: prev.decks.map((d) =>
        d.id === session.deckId
          ? {
              ...d,
              readinessScore: nextReadiness,
              weakSlideIndices: weakIndices,
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    }));
    setSelectedSessionId(session.id);
    setActiveView('report');
  };

  const handleDeleteRecording = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, hasRecording: false, audioUrl: undefined }
          : s
      ),
    }));
  };

  const handleTogglePlanItem = (planId: string) => {
    setState((prev) => ({
      ...prev,
      planItems: prev.planItems.map((p) =>
        p.id === planId ? { ...p, completed: !p.completed } : p
      ),
    }));
  };

  const handleUpdateQuestion = (
    questionId: string,
    patch: Partial<QAQuestion>
  ) => {
    setState((prev) => {
      const currentList =
        prev.qaByDeck[activeDeck.id] ?? generateQAFromDeck(activeDeck);
      return {
        ...prev,
        qaByDeck: {
          ...prev.qaByDeck,
          [activeDeck.id]: currentList.map((q) =>
            q.id === questionId ? { ...q, ...patch } : q
          ),
        },
      };
    });
  };

  const handleAddQuestion = (question: QAQuestion) => {
    setState((prev) => {
      const currentList =
        prev.qaByDeck[activeDeck.id] ?? generateQAFromDeck(activeDeck);
      return {
        ...prev,
        qaByDeck: {
          ...prev.qaByDeck,
          [activeDeck.id]: [...currentList, question],
        },
      };
    });
  };

  const nextSessionNumber =
    Math.max(4, ...state.sessions.map((s) => s.sessionNumber)) + 1;

  return (
    <AppShell
      activeView={activeView}
      onNavigate={(view) => {
        if (view === 'practice') {
          handleStartPractice(0, false);
        } else {
          setActiveView(view);
        }
      }}
      mobileFrameMode={mobileFrameMode}
      onToggleMobileFrame={() => setMobileFrameMode((v) => !v)}
      userName={state.userName}
      onEditName={handleEditName}
    >
      {activeView === 'home' && (
        <BerandaView
          userName={state.userName}
          decks={state.decks}
          activeDeck={activeDeck}
          sessions={state.sessions}
          planItems={state.planItems}
          onSelectDeck={(deckId) =>
            setState((prev) => ({ ...prev, activeDeckId: deckId }))
          }
          onStartPractice={handleStartPractice}
          onNavigate={setActiveView}
          onTogglePlanItem={handleTogglePlanItem}
        />
      )}

      {activeView === 'upload' && (
        <UploadView
          existingDeck={activeDeck}
          onBack={() => setActiveView('home')}
          onCreateDeckAndStart={handleCreateDeckAndStart}
        />
      )}

      {activeView === 'practice' && (
        <LatihanView
          key={`${activeDeck.id}-${practiceStartIndex}-${practiceSingleSlide}`}
          deck={activeDeck}
          initialSlideIndex={practiceStartIndex}
          singleSlideMode={practiceSingleSlide}
          sessionNumber={nextSessionNumber}
          onBack={() => setActiveView('home')}
          onFinishSession={handleFinishSession}
        />
      )}

      {activeView === 'report' && (
        <LaporanView
          sessions={state.sessions}
          selectedSessionId={selectedSessionId}
          onSelectSession={setSelectedSessionId}
          onBack={() => setActiveView('home')}
          onRepeatSlide={(slideIdx) => handleStartPractice(slideIdx, true)}
          onGoToQA={() => setActiveView('qa')}
          onDeleteRecording={handleDeleteRecording}
        />
      )}

      {activeView === 'qa' && (
        <TanyaJawabView
          questions={activeQA}
          onBack={() => setActiveView('home')}
          onUpdateQuestion={handleUpdateQuestion}
          onAddQuestion={handleAddQuestion}
        />
      )}
    </AppShell>
  );
}

export default App;
