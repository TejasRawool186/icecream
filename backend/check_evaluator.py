import sys
sys.path.insert(0, '.')
from app.sessions.evaluator import evaluate_answer

passed = 0
failed = 0

def check(label, result, expected_correct):
    global passed, failed
    is_correct, details = result
    if is_correct == expected_correct:
        print(f"  OK   {label}: is_correct={is_correct} details={details}")
        passed += 1
    else:
        print(f"  FAIL {label}: expected={expected_correct} got={is_correct} details={details}")
        failed += 1

print("=== Evaluator unit tests ===\n")

# Multiple choice
check("MCQ correct", evaluate_answer("multiple_choice", "FastAPI", "FastAPI"), True)
check("MCQ wrong", evaluate_answer("multiple_choice", "Django", "FastAPI"), False)
check("MCQ case-insensitive", evaluate_answer("multiple_choice", "fastapi", "FastAPI"), True)

# True/False
check("T/F correct True", evaluate_answer("true_false", "True", "True"), True)
check("T/F correct False", evaluate_answer("true_false", "False", "False"), True)
check("T/F wrong", evaluate_answer("true_false", "True", "False"), False)
check("T/F case", evaluate_answer("true_false", "true", "True"), True)

# Fill blank
check("Fill blank correct", evaluate_answer("fill_blank", "FastAPI", "FastAPI"), True)
check("Fill blank wrong", evaluate_answer("fill_blank", "Django", "FastAPI"), False)
check("Fill blank case", evaluate_answer("fill_blank", "fastapi", "FastAPI"), True)

# Single word
check("Single word exact", evaluate_answer("single_word", "PostgreSQL", "PostgreSQL"), True)
check("Single word prefix", evaluate_answer("single_word", "Postgres", "PostgreSQL"), True)
check("Single word wrong", evaluate_answer("single_word", "MySQL", "PostgreSQL"), False)
check("Single word short prefix skip", evaluate_answer("single_word", "Po", "PostgreSQL"), False)

# Yes/No
check("Yes/No yes correct", evaluate_answer("yes_no", "Yes", "Yes"), True)
check("Yes/No no correct", evaluate_answer("yes_no", "No", "No"), True)
check("Yes/No wrong", evaluate_answer("yes_no", "Yes", "No"), False)
check("Yes/No case", evaluate_answer("yes_no", "yes", "Yes"), True)

# Odd one out
check("Odd one out correct", evaluate_answer("odd_one_out", "React", "React"), True)
check("Odd one out wrong", evaluate_answer("odd_one_out", "FastAPI", "React"), False)

# Guess the answer
check("Guess correct", evaluate_answer("guess_the_answer", "FastAPI", "FastAPI"), True)
check("Guess wrong", evaluate_answer("guess_the_answer", "Django", "FastAPI"), False)
check("Guess case", evaluate_answer("guess_the_answer", "fastapi", "FastAPI"), True)

# Short answer - keyword rubric
rubric = {
    "keywords": ["FastAPI", "Python", "backend", "async"],
    "min_keywords": 2,
}
good_answer = "The backend is built with FastAPI, a Python async framework."
bad_answer = "It is a web server."
check("Short answer good", evaluate_answer("short_answer", good_answer, "expected", rubric), True)
check("Short answer bad", evaluate_answer("short_answer", bad_answer, "expected", rubric), False)

# Short answer - no rubric (self-assess)
r2, d2 = evaluate_answer("short_answer", "some answer", "expected", None)
assert not r2, "No rubric should return False for auto-grading"
assert d2 and not d2.get("auto_graded"), "Should flag as not auto-graded"
print(f"  OK   Short answer no rubric: auto_graded={d2.get('auto_graded')}")
passed += 1

# Empty answer
check("Empty answer", evaluate_answer("multiple_choice", "", "FastAPI"), False)
check("Whitespace answer", evaluate_answer("multiple_choice", "   ", "FastAPI"), False)

print(f"\n{'='*40}")
print(f"Results: {passed} passed, {failed} failed")
if failed == 0:
    print("All evaluator tests PASSED!")
else:
    sys.exit(1)
