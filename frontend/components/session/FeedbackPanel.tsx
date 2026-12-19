import { CheckCircle, XCircle, FileText } from "lucide-react";
import type { AnswerFeedback } from "@/lib/api";
import { Button } from "@/components/ui/button";

interface FeedbackPanelProps {
  feedback: AnswerFeedback;
  onNext: () => void;
  isLast: boolean;
}

export function FeedbackPanel({ feedback, onNext, isLast }: FeedbackPanelProps) {
  const { is_correct } = feedback;

  return (
    <div className="space-y-4" aria-live="polite">
      {/* Correct / Incorrect banner */}
      <div
        className={
          is_correct
            ? "flex items-center gap-3 p-4 rounded-lg bg-mint/15 border border-mint/40"
            : "flex items-center gap-3 p-4 rounded-lg bg-berry/10 border border-berry/30"
        }
      >
        {is_correct ? (
          <CheckCircle
            className="w-6 h-6 text-mint shrink-0"
            aria-hidden="true"
          />
        ) : (
          <XCircle
            className="w-6 h-6 text-berry shrink-0"
            aria-hidden="true"
          />
        )}
        <div>
          <p
            className={`font-heading font-bold ${
              is_correct ? "text-green-800" : "text-berry"
            }`}
          >
            {is_correct ? "Correct!" : "Incorrect"}
          </p>
          {!is_correct && (
            <p className="text-sm text-text-secondary mt-0.5">
              Correct answer:{" "}
              <span className="font-semibold text-arctic">
                {feedback.correct_answer}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Your answer (if wrong) */}
      {!is_correct && (
        <div className="text-sm text-text-secondary">
          Your answer:{" "}
          <span className="font-medium text-berry">{feedback.submitted_answer}</span>
        </div>
      )}

      {/* Short answer semantic / keyword breakdown */}
      {feedback.evaluation_details?.auto_graded === true && (
        <div className="p-3 rounded-md bg-surface-card border border-border-ice text-sm space-y-1">
          <p className="font-medium text-text-secondary">
            {feedback.evaluation_details?.semantic_graded ? "Semantic evaluation: " : "Keyword match: "}
            <span className="text-arctic font-bold">
              {feedback.evaluation_details.score_fraction as string}
            </span>
          </p>
          {typeof feedback.evaluation_details.feedback === "string" && feedback.evaluation_details.feedback && (
            <p className="text-xs text-text-secondary">{feedback.evaluation_details.feedback}</p>
          )}
          {Array.isArray(feedback.evaluation_details.keywords_found) &&
            (feedback.evaluation_details.keywords_found as string[]).length > 0 && (
              <p className="text-mint text-xs">
                Covered: {(feedback.evaluation_details.keywords_found as string[]).join(", ")}
              </p>
            )}
          {Array.isArray(feedback.evaluation_details.keywords_missing) &&
            (feedback.evaluation_details.keywords_missing as string[]).length > 0 && (
              <p className="text-berry text-xs">
                Missing: {(feedback.evaluation_details.keywords_missing as string[]).join(", ")}
              </p>
            )}
        </div>
      )}

      {/* Explanation */}
      <div className="p-3 rounded-md bg-ice/40 border border-border-ice">
        <p className="text-xs font-medium text-text-muted mb-1">Explanation</p>
        <p className="text-sm font-body text-text-secondary">{feedback.explanation}</p>
      </div>

      {/* Source */}
      <div className="flex items-center gap-1.5">
        <FileText className="w-3.5 h-3.5 text-text-muted shrink-0" aria-hidden="true" />
        <span className="text-xs font-mono text-text-muted truncate">
          {feedback.source_reference}
        </span>
      </div>

      {/* Next button */}
      <Button onClick={onNext} size="lg" className="w-full">
        {isLast ? "Finish Quiz" : "Next Question"}
      </Button>
    </div>
  );
}
