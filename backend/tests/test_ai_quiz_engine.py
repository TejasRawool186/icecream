"""
Verification tests for the AI-powered adaptive quiz engine, extraction quality,
validation pipeline, no-fallback error handling, and answer evaluation.
"""

from __future__ import annotations

import asyncio
import glob
import unittest
from pathlib import Path

from app.ai.knowledge_service import (
    CombinedKnowledge,
    DocumentKnowledge,
    compute_chunks_hash,
)
from app.ai.provider import AIProviderError, GeminiFlashProvider, TokenUsage
from app.ingestion.pdf_parser import extract_pdf_with_quality
from app.quiz.engine import _ai_item_to_generated
from app.quiz.schemas import (
    ALL_ACTIVITY_TYPES,
    QUIZ_MODE_CONFIG,
    AIQuestionBatch,
    AIQuestionItem,
    GeneratedQuestion,
    QuestionCountEstimate,
    QuizConfig,
    SourceEvidence,
    ValidationAuditBatch,
    ValidationAuditItem,
    resolve_mode,
)
from app.quiz.validator import DuplicateDetector, validate_question
from app.sessions.evaluator import ShortAnswerEvalResult, evaluate_answer, evaluate_answer_async


class _MockAIProvider:
    """Deterministic mock AI provider for offline pipeline verification."""

    async def generate_structured(
        self,
        prompt: str,
        response_schema,
        *,
        system_instruction: str = "",
        temperature: float = 0.2,
    ):
        usage = TokenUsage(input_tokens=120, output_tokens=80, total_tokens=200, model="gemini-2.5-flash")
        if response_schema is ShortAnswerEvalResult:
            return (
                ShortAnswerEvalResult(
                    is_correct=True,
                    score_fraction="2/2",
                    correct_concepts=["FlowNet3D", "scene flow"],
                    missing_points=[],
                    contradictions=[],
                    feedback="Accurately explains how FlowNet3D estimates point-level motion.",
                ),
                usage,
            )
        raise AssertionError(f"Unexpected schema in mock: {response_schema}")


class TestQuizModesAndSchemas(unittest.TestCase):
    def test_three_finalized_modes(self):
        self.assertEqual(set(QUIZ_MODE_CONFIG.keys()), {"quick_quiz", "standard_assessment", "deep_assessment"})
        self.assertEqual(resolve_mode("quick_quiz"), "quick_quiz")
        self.assertEqual(resolve_mode("standard_assessment"), "standard_assessment")
        self.assertEqual(resolve_mode("deep_assessment"), "deep_assessment")
        self.assertEqual(resolve_mode(None, "intermediate"), "standard_assessment")
        self.assertEqual(resolve_mode(None, "advanced"), "deep_assessment")

    def test_all_eight_question_types_validate(self):
        ev = [SourceEvidence(source_id="s1", source_type="pdf", page=2, section="Method", evidence="FlowNet3D estimates scene flow.")]
        samples = [
            ("multiple_choice", "Which model estimates scene flow?", ["FlowNet3D", "PointNet++", "ResNet", "PointRCNN"], "FlowNet3D", []),
            ("true_false", "FlowNet3D estimates point-level scene flow.", ["True", "False"], "True", []),
            ("yes_no", "Does the paper use FlowNet3D for scene flow?", ["Yes", "No"], "Yes", []),
            ("fill_blank", "The model ______ estimates point-level scene flow.", None, "FlowNet3D", ["FlowNet3D"]),
            ("single_word", "Name the model used for scene flow estimation.", None, "FlowNet3D", []),
            ("odd_one_out", "Which model is not a 3D point cloud architecture?", ["FlowNet3D", "PointNet++", "PointRCNN", "ResNet-50"], "ResNet-50", []),
            ("guess_the_answer", "I estimate 3D motion vectors between consecutive point clouds.", None, "FlowNet3D", ["FlowNet3D"]),
            ("short_answer", "Explain the role of FlowNet3D in the pipeline.", None, "It estimates point-level scene flow.", ["point-level", "scene flow"]),
        ]
        for qtype, text, opts, ans, pts in samples:
            item = AIQuestionItem(
                question_id=f"q_{qtype}",
                type=qtype,
                difficulty="beginner",
                topic="Scene Flow",
                question=text,
                options=opts,
                correct_answer=ans,
                acceptable_answers=pts if qtype in ("fill_blank", "guess_the_answer") else [],
                required_points=pts if qtype == "short_answer" else [],
                explanation="Supported on page 2 of the paper.",
                sources=ev,
            )
            gq = _ai_item_to_generated(item, "beginner")
            self.assertEqual(validate_question(gq), [], f"Failed for {qtype}")

    def test_deduplication_rejects_near_duplicates(self):
        deduper = DuplicateDetector()
        ev = [SourceEvidence(source_id="s1", evidence="FlowNet3D estimates scene flow.")]
        q1 = GeneratedQuestion(
            activity_type="multiple_choice",
            question_text="Which model is used to estimate scene flow in point clouds?",
            options=["FlowNet3D", "PointRCNN", "PointNet++", "ResNet"],
            correct_answer="FlowNet3D",
            explanation="FlowNet3D estimates point-level scene flow.",
            source_reference="Method p.2",
            sources=ev,
        )
        q2 = GeneratedQuestion(
            activity_type="single_word",
            question_text="Which model is used to estimate scene flow in point clouds?",
            correct_answer="FlowNet3D",
            explanation="FlowNet3D estimates point-level scene flow.",
            source_reference="Method p.2",
            sources=ev,
        )
        self.assertFalse(deduper.is_duplicate(q1))
        self.assertTrue(deduper.is_duplicate(q2))

    def test_missing_api_key_raises_no_silent_fallback(self):
        provider = GeminiFlashProvider(api_key="")
        with self.assertRaises(AIProviderError) as ctx:
            asyncio.run(provider.generate_structured("test", QuestionCountEstimate))
        self.assertEqual(ctx.exception.code, "missing_api_key")
        self.assertFalse(ctx.exception.retryable)

    def test_semantic_short_answer_evaluation(self):
        is_ok, details = asyncio.run(
            evaluate_answer_async(
                "short_answer",
                "It computes 3D motion vectors per point using FlowNet3D.",
                "FlowNet3D estimates point-level scene flow.",
                {"required_points": ["FlowNet3D", "scene flow"]},
                question_text="Explain FlowNet3D's role.",
                source_evidence="FlowNet3D estimates point-level scene flow.",
                provider=_MockAIProvider(),
            )
        )
        self.assertTrue(is_ok)
        self.assertTrue(details["semantic_graded"])

    def test_deterministic_alias_evaluation(self):
        ok, _ = evaluate_answer("fill_blank", "flownet 3d", "FlowNet3D", {"acceptable_answers": ["FlowNet 3D"]})
        self.assertTrue(ok)

    def test_uploaded_pdfs_extraction_quality(self):
        pdfs = glob.glob(str(Path("data/uploads") / "**" / "*.pdf"), recursive=True)
        for pdf_path in pdfs[:3]:
            raw = Path(pdf_path).read_bytes()
            blocks, report = extract_pdf_with_quality(raw, Path(pdf_path).name)
            self.assertGreater(len(blocks), 0)
            self.assertGreater(report.page_count, 0)


if __name__ == "__main__":
    unittest.main()

