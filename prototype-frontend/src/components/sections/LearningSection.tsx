import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { QuizDemo } from '../quiz/QuizDemo';

interface LearningSectionProps {
  completedQuizIds: string[];
  onCompleteQuestion: (questionId: string) => void;
}

export function LearningSection({
  completedQuizIds,
  onCompleteQuestion,
}: LearningSectionProps) {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="studio"
      aria-labelledby="studio-heading"
      className="relative bg-[#F5FCFF] py-20 sm:py-28 text-[#07194D]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <h2
            id="studio-heading"
            className="font-display text-[clamp(2rem,4vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#07194D] text-balance"
          >
            Don&apos;t just read it. Know it.
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#153D8A]/80">
            Practice real system rules across eight interactive formats—try one right now.
          </p>
        </motion.div>

        <QuizDemo
          completedIds={completedQuizIds}
          onCompleteQuestion={onCompleteQuestion}
        />
      </div>
    </section>
  );
}
