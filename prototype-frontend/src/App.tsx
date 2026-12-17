import { useCallback, useState } from 'react';
import { Snowfall } from './components/hero/Snowfall';
import { WinterHero } from './components/hero/WinterHero';
import { FooterSection } from './components/sections/FooterSection';
import { ConvergenceScene } from './components/storyline/ConvergenceScene';
import { ScatteredScene } from './components/storyline/ScatteredScene';
import { UnderstandingScene } from './components/storyline/UnderstandingScene';
import { GetStartedModal } from './components/ui/GetStartedModal';
import { TopNav } from './components/ui/TopNav';

export default function App() {
  const [modalOpen, setModalOpen] = useState(false);
  const [completedQuizIds, setCompletedQuizIds] = useState<string[]>([]);
  const [completedLessons, setCompletedLessons] = useState<string[]>(['lesson-org']);

  const markLessonDone = useCallback((lessonId: string) => {
    setCompletedLessons((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
  }, []);

  const toggleLesson = useCallback((lessonId: string) => {
    setCompletedLessons((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  }, []);

  const handleCompleteQuestion = useCallback((questionId: string) => {
    setCompletedQuizIds((prev) => (prev.includes(questionId) ? prev : [...prev, questionId]));
  }, []);

  return (
    <div className="relative min-h-screen bg-[#07194D]">
      {/* Skip to content link for keyboard accessibility */}
      <a
        href="#problem"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#FFB84E] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#07194D]"
      >
        Skip to content
      </a>

      {/* Lightweight canvas snowfall across the full winter experience */}
      <Snowfall />

      {/* Minimal 3-zone top navigation */}
      <TopNav onGetStarted={() => setModalOpen(true)} />

      <main>
        {/* Existing 2.5D Layered Winter Mountain Hero (unchanged) */}
        <WinterHero onGetStarted={() => setModalOpen(true)} />

        {/* Redesigned Middle Storyline: "From scattered information to shared understanding." */}
        <ScatteredScene />
        <ConvergenceScene />
        <UnderstandingScene
          completedQuizIds={completedQuizIds}
          onCompleteQuestion={handleCompleteQuestion}
          completedLessons={completedLessons}
          onMarkLesson={markLessonDone}
          onToggleLesson={toggleLesson}
        />
      </main>

      {/* Existing Winter Snowy-Field Footer (unchanged) */}
      <FooterSection onGetStarted={() => setModalOpen(true)} />

      {/* Accessible Get Started Dialog */}
      <GetStartedModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
