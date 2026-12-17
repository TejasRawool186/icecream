"""
Phase 4 verification: test all 8 generators + validator + duplicate detector.
"""
import sys, json
sys.path.insert(0, '.')

from app.quiz.generators import (
    gen_multiple_choice, gen_true_false, gen_fill_blank,
    gen_single_word, gen_short_answer, gen_yes_no,
    gen_odd_one_out, gen_guess_the_answer,
)
from app.quiz.validator import validate_question, DuplicateDetector
from app.quiz.schemas import GeneratedQuestion

# ── Sample data ──────────────────────────────────────────────────────────────
CHUNK = {
    "id": "c1",
    "content": (
        "The backend is implemented using FastAPI, a modern Python web framework. "
        "It runs on Amazon EC2 with Nginx as the reverse proxy. "
        "Data is stored in PostgreSQL for relational records and Redis for caching. "
        "Authentication uses JWT tokens issued by the FastAPI auth service."
    ),
    "heading": "Backend Architecture",
    "source_reference": "icecream_srs.pdf — p.4 — § Backend Architecture",
    "page_number": 4,
}

CHUNK_MULTI = {
    "id": "c2",
    "content": (
        "The frontend uses React for UI components, Next.js as the framework, and "
        "TypeScript for type safety. Vercel hosts the production deployment."
    ),
    "heading": "Frontend Stack",
    "source_reference": "icecream_srs.pdf — p.2 — § Frontend Stack",
    "page_number": 2,
}

ENTITIES = [
    {"id": "e1", "name": "FastAPI",    "entity_type": "framework",  "source_reference": "p.4"},
    {"id": "e2", "name": "Python",     "entity_type": "language",   "source_reference": "p.4"},
    {"id": "e3", "name": "PostgreSQL", "entity_type": "database",   "source_reference": "p.4"},
    {"id": "e4", "name": "Redis",      "entity_type": "database",   "source_reference": "p.4"},
    {"id": "e5", "name": "Amazon EC2", "entity_type": "service",    "source_reference": "p.4"},
    {"id": "e6", "name": "Nginx",      "entity_type": "tool",       "source_reference": "p.4"},
    {"id": "e7", "name": "JWT",        "entity_type": "technology", "source_reference": "p.4"},
    {"id": "e8", "name": "React",      "entity_type": "framework",  "source_reference": "p.2"},
    {"id": "e9", "name": "Next.js",    "entity_type": "framework",  "source_reference": "p.2"},
    {"id":"e10", "name": "TypeScript", "entity_type": "language",   "source_reference": "p.2"},
    {"id":"e11", "name": "Vercel",     "entity_type": "service",    "source_reference": "p.2"},
]

passed = 0
failed = 0

def check(label, q):
    global passed, failed
    if q is None:
        print(f"  SKIP (None returned) — {label}")
        return
    errors = validate_question(q)
    if errors:
        print(f"  FAIL — {label}: {errors}")
        failed += 1
    else:
        print(f"  OK   — {label} [{q.activity_type}]: {q.question_text[:60]!r}")
        passed += 1

print("=== Generator tests ===")

q1 = gen_multiple_choice(CHUNK, ENTITIES)
check("MCQ", q1)
if q1:
    assert q1.options and len(q1.options) >= 2, "MCQ needs options"
    assert q1.correct_answer in (q1.options or []), "Correct answer must be in options"

q2 = gen_true_false(CHUNK, ENTITIES)
check("True/False", q2)
if q2:
    assert q2.options == ["True", "False"], "T/F needs True/False options"
    assert q2.correct_answer in ["True", "False"]

q3 = gen_fill_blank(CHUNK, ENTITIES)
check("Fill Blank", q3)
if q3:
    assert "______" in q3.question_text, "Must contain blank"

q4 = gen_single_word(CHUNK, ENTITIES)
check("Single Word", q4)

q5 = gen_short_answer(CHUNK, ENTITIES)
check("Short Answer", q5)
if q5:
    assert q5.evaluation_rubric is not None, "Short answer needs rubric"
    assert "keywords" in q5.evaluation_rubric

q6 = gen_yes_no(CHUNK, ENTITIES)
check("Yes/No", q6)
if q6:
    assert q6.options == ["Yes", "No"]
    assert q6.correct_answer in ["Yes", "No"]

# Odd one out needs multi-type chunk
q7 = gen_odd_one_out(CHUNK, ENTITIES)
check("Odd One Out", q7)

q8 = gen_guess_the_answer(CHUNK, ENTITIES)
check("Guess the Answer", q8)
if q8:
    assert q8.evaluation_rubric is not None
    assert "hints" in q8.evaluation_rubric

print(f"\n=== Validator tests ===")

# Valid question
valid_q = GeneratedQuestion(
    activity_type="multiple_choice",
    question_text="Which framework powers the backend API?",
    options=["FastAPI", "Django", "Flask", "Express"],
    correct_answer="FastAPI",
    explanation="FastAPI is explicitly stated as the backend framework.",
    source_reference="doc.pdf — p.1 — § Architecture",
    difficulty="beginner",
)
errs = validate_question(valid_q)
if not errs:
    print("  OK   — Valid question passes validation")
    passed += 1
else:
    print(f"  FAIL — Valid question failed: {errs}")
    failed += 1

# Missing source_reference
bad_q = GeneratedQuestion(
    activity_type="true_false",
    question_text="The backend uses FastAPI.",
    options=["True", "False"],
    correct_answer="True",
    explanation="As stated in the docs.",
    source_reference="",  # MISSING
    difficulty="beginner",
)
errs = validate_question(bad_q)
if "Missing source_reference." in errs:
    print("  OK   — Missing source_ref caught")
    passed += 1
else:
    print(f"  FAIL — Missing source_ref not caught: {errs}")
    failed += 1

# Correct answer not in options
bad_opts = GeneratedQuestion(
    activity_type="multiple_choice",
    question_text="Which framework is used for the backend?",
    options=["Django", "Flask", "Express", "Rails"],
    correct_answer="FastAPI",  # NOT in options
    explanation="FastAPI is used.",
    source_reference="doc.pdf — p.1",
    difficulty="beginner",
)
errs = validate_question(bad_opts)
if any("correct_answer" in e for e in errs):
    print("  OK   — Correct answer not in options caught")
    passed += 1
else:
    print(f"  FAIL — Correct answer not in options not caught: {errs}")
    failed += 1

# Fill blank missing placeholder
bad_blank = GeneratedQuestion(
    activity_type="fill_blank",
    question_text="The framework is FastAPI.",  # no ______
    correct_answer="FastAPI",
    explanation="It is FastAPI.",
    source_reference="doc.pdf — p.1",
    difficulty="beginner",
)
errs = validate_question(bad_blank)
if any("______" in e for e in errs):
    print("  OK   — Fill blank missing placeholder caught")
    passed += 1
else:
    print(f"  FAIL — Fill blank placeholder not caught: {errs}")
    failed += 1

print(f"\n=== Duplicate detector tests ===")
det = DuplicateDetector()
q_a = GeneratedQuestion(
    activity_type="single_word",
    question_text="What framework is used?",
    correct_answer="FastAPI",
    explanation="FastAPI.",
    source_reference="doc.pdf — p.1",
    difficulty="beginner",
)
q_b = GeneratedQuestion(
    activity_type="single_word",
    question_text="What framework is used?",  # same text → duplicate
    correct_answer="FastAPI",
    explanation="FastAPI.",
    source_reference="doc.pdf — p.2",  # different ref but same question
    difficulty="beginner",
)
q_c = GeneratedQuestion(
    activity_type="single_word",
    question_text="Which database is used for caching?",  # different
    correct_answer="Redis",
    explanation="Redis for caching.",
    source_reference="doc.pdf — p.3",
    difficulty="beginner",
)
assert not det.is_duplicate(q_a), "First should not be duplicate"
assert det.is_duplicate(q_b), "Same question text should be duplicate"
assert not det.is_duplicate(q_c), "Different question should not be duplicate"
print("  OK   — Duplicate detection working correctly")
passed += 1

print(f"\n{'='*40}")
print(f"Results: {passed} passed, {failed} failed")
if failed == 0:
    print("All Phase 4 unit tests PASSED!")
else:
    print("SOME TESTS FAILED — see above")
    sys.exit(1)
