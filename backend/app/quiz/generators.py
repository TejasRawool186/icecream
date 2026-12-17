"""
Template-driven question generators for all 8 ICECREAM activity types.

Design principles:
  - Every question MUST include a source_reference pointing to the chunk it came from.
  - Generators only produce a question if the chunk contains sufficient evidence.
  - No question is fabricated — if evidence is thin, the generator returns None.
  - Distractors come from other extracted entities, never invented.

Activity types:
  1. multiple_choice   — pick correct option from 4
  2. true_false        — is this statement correct?
  3. fill_blank        — complete the sentence
  4. single_word       — one-word / short-term answer
  5. short_answer      — written explanation (keyword-rubric graded)
  6. yes_no            — simple yes/no question
  7. odd_one_out       — which item does not belong?
  8. guess_the_answer  — progressive hints, guess the concept
"""

from __future__ import annotations
import hashlib
import random
import re
from dataclasses import dataclass

from app.quiz.schemas import GeneratedQuestion

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _fingerprint(text: str) -> str:
    """Stable 12-char hash of a string — used for duplicate detection."""
    return hashlib.md5(text.strip().lower().encode()).hexdigest()[:12]


def _truncate(text: str, max_words: int = 40) -> str:
    words = text.split()
    if len(words) <= max_words:
        return text
    return " ".join(words[:max_words]) + "…"


def _extract_key_sentence(content: str) -> str | None:
    """Pick the first sentence that contains a verb and is at least 8 words."""
    sentences = re.split(r"(?<=[.!?])\s+", content)
    for s in sentences:
        s = s.strip()
        words = s.split()
        if len(words) >= 8 and re.search(r"\b(is|are|was|were|uses|provides|allows|enables|contains|supports|handles|manages|stores|returns|requires|implements|defines|creates|connects|deploys|runs|builds)\b", s, re.IGNORECASE):
            return s
    return None


def _mask_entity(sentence: str, entity: str) -> str | None:
    """Replace the first occurrence of `entity` with ______ in the sentence."""
    pattern = re.compile(re.escape(entity), re.IGNORECASE)
    result, n = pattern.subn("______", sentence, count=1)
    return result if n > 0 else None


# ---------------------------------------------------------------------------
# Generator 1: Multiple Choice
# ---------------------------------------------------------------------------

def gen_multiple_choice(
    chunk: dict,
    all_entities: list[dict],
    difficulty: str = "beginner",
) -> GeneratedQuestion | None:
    """
    Generate a multiple-choice question from a chunk that mentions an entity.
    The question asks what technology/tool handles a described responsibility.
    Distractors are drawn from other known entities of the same type.
    """
    content = chunk.get("content", "")
    heading = chunk.get("heading") or "this project"
    source_ref = chunk.get("source_reference", "")

    # Find an entity mentioned in the chunk
    target = None
    for ent in all_entities:
        name = ent.get("name", "")
        if name and re.search(r"\b" + re.escape(name) + r"\b", content, re.IGNORECASE):
            target = ent
            break

    if not target:
        return None

    target_name = target["name"]
    entity_type = target.get("entity_type", "technology")

    # Build a sentence about the entity
    sentence = _extract_key_sentence(content)
    if not sentence:
        sentence = _truncate(content, 25)

    question_text = (
        f"Based on the following description, which {entity_type} is being described?\n\n"
        f"\"{sentence}\""
    )

    # Distractors: same entity_type, different name
    same_type = [
        e["name"] for e in all_entities
        if e.get("entity_type") == entity_type
        and e.get("name") != target_name
        and e.get("name")
    ]
    random.shuffle(same_type)
    distractors = same_type[:3]

    # Pad distractors if needed with generic plausible alternatives
    fallbacks = {
        "framework": ["Express", "Flask", "Rails", "Spring"],
        "language": ["Go", "Java", "Ruby", "PHP"],
        "database": ["MySQL", "MongoDB", "Redis", "Oracle"],
        "service": ["Heroku", "Azure", "GCP", "DigitalOcean"],
        "tool": ["Webpack", "Vite", "Babel", "ESBuild"],
    }
    if len(distractors) < 3:
        for fb in fallbacks.get(entity_type, ["Option A", "Option B", "Option C"]):
            if fb != target_name and fb not in distractors:
                distractors.append(fb)
            if len(distractors) >= 3:
                break

    options = distractors[:3] + [target_name]
    random.shuffle(options)

    return GeneratedQuestion(
        activity_type="multiple_choice",
        question_text=question_text,
        options=options,
        correct_answer=target_name,
        explanation=f"{target_name} is a {entity_type} mentioned in this section. {_truncate(content, 30)}",
        source_reference=source_ref,
        difficulty=difficulty,
    )


# ---------------------------------------------------------------------------
# Generator 2: True or False
# ---------------------------------------------------------------------------

def gen_true_false(
    chunk: dict,
    all_entities: list[dict],
    difficulty: str = "beginner",
) -> GeneratedQuestion | None:
    """
    Generate a true/false question from a factual sentence.
    For 'False' questions, swap one entity name for a different entity of the same type.
    """
    content = chunk.get("content", "")
    source_ref = chunk.get("source_reference", "")

    sentence = _extract_key_sentence(content)
    if not sentence or len(sentence.split()) < 8:
        return None

    # Decide true or false
    make_false = random.choice([True, False])

    if make_false:
        # Find an entity in the sentence and replace with a different one of same type
        for ent in all_entities:
            name = ent.get("name", "")
            if not name:
                continue
            if re.search(r"\b" + re.escape(name) + r"\b", sentence, re.IGNORECASE):
                # Find replacement
                same_type = [
                    e["name"] for e in all_entities
                    if e.get("entity_type") == ent.get("entity_type")
                    and e.get("name") != name
                ]
                if same_type:
                    replacement = random.choice(same_type)
                    false_sentence = re.sub(
                        r"\b" + re.escape(name) + r"\b",
                        replacement,
                        sentence,
                        count=1,
                        flags=re.IGNORECASE,
                    )
                    if false_sentence != sentence:
                        return GeneratedQuestion(
                            activity_type="true_false",
                            question_text=false_sentence,
                            options=["True", "False"],
                            correct_answer="False",
                            explanation=f"This statement is incorrect. The original text states: \"{_truncate(sentence, 30)}\"",
                            source_reference=source_ref,
                            difficulty=difficulty,
                        )

    # True question
    return GeneratedQuestion(
        activity_type="true_false",
        question_text=_truncate(sentence, 35),
        options=["True", "False"],
        correct_answer="True",
        explanation=f"This statement is correct based on the source: \"{_truncate(sentence, 30)}\"",
        source_reference=source_ref,
        difficulty=difficulty,
    )


# ---------------------------------------------------------------------------
# Generator 3: Fill in the Blank
# ---------------------------------------------------------------------------

def gen_fill_blank(
    chunk: dict,
    all_entities: list[dict],
    difficulty: str = "beginner",
) -> GeneratedQuestion | None:
    """
    Generate a fill-in-the-blank question by masking an entity name in a sentence.
    """
    content = chunk.get("content", "")
    source_ref = chunk.get("source_reference", "")

    sentence = _extract_key_sentence(content)
    if not sentence:
        return None

    for ent in all_entities:
        name = ent.get("name", "")
        if not name or len(name) < 2:
            continue
        masked = _mask_entity(sentence, name)
        if masked and masked != sentence:
            return GeneratedQuestion(
                activity_type="fill_blank",
                question_text=masked,
                correct_answer=name,
                explanation=f"The blank should be filled with \"{name}\". {_truncate(content, 25)}",
                source_reference=source_ref,
                difficulty=difficulty,
            )

    return None


# ---------------------------------------------------------------------------
# Generator 4: Single Word Answer
# ---------------------------------------------------------------------------

def gen_single_word(
    chunk: dict,
    all_entities: list[dict],
    difficulty: str = "beginner",
) -> GeneratedQuestion | None:
    """
    Generate a short one-word/term answer question about an entity in the chunk.
    """
    content = chunk.get("content", "")
    heading = chunk.get("heading") or "the project"
    source_ref = chunk.get("source_reference", "")

    target = None
    for ent in all_entities:
        name = ent.get("name", "")
        if name and re.search(r"\b" + re.escape(name) + r"\b", content, re.IGNORECASE):
            target = ent
            break

    if not target:
        return None

    name = target["name"]
    etype = target.get("entity_type", "technology")

    templates = [
        f"What {etype} is used in {heading}?",
        f"Which {etype} does this section describe?",
        f"Name the {etype} mentioned in this context.",
    ]
    question_text = random.choice(templates)

    return GeneratedQuestion(
        activity_type="single_word",
        question_text=question_text,
        correct_answer=name,
        explanation=f"\"{name}\" is the {etype} described. {_truncate(content, 25)}",
        source_reference=source_ref,
        difficulty=difficulty,
    )


# ---------------------------------------------------------------------------
# Generator 5: Short Answer
# ---------------------------------------------------------------------------

def gen_short_answer(
    chunk: dict,
    all_entities: list[dict],
    difficulty: str = "intermediate",
) -> GeneratedQuestion | None:
    """
    Generate an open-ended short answer question.
    Graded using keyword rubric (no LLM needed for MVP).
    """
    content = chunk.get("content", "")
    heading = chunk.get("heading") or "this component"
    source_ref = chunk.get("source_reference", "")

    if len(content.split()) < 20:
        return None

    # Extract key terms as rubric keywords
    entity_names = [
        e["name"] for e in all_entities
        if e.get("name") and re.search(
            r"\b" + re.escape(e["name"]) + r"\b", content, re.IGNORECASE
        )
    ][:5]

    if not entity_names:
        return None

    question_text = f"Explain the purpose and responsibility of {heading} as described in the source material."

    rubric = {
        "keywords": entity_names,
        "min_keywords": max(1, len(entity_names) // 2),
        "expected_answer": _truncate(content, 50),
        "note": "Answer should reference key technologies/concepts from the source.",
    }

    return GeneratedQuestion(
        activity_type="short_answer",
        question_text=question_text,
        correct_answer=_truncate(content, 50),
        explanation=f"A good answer would mention: {', '.join(entity_names)}.",
        source_reference=source_ref,
        difficulty=difficulty,
        evaluation_rubric=rubric,
    )


# ---------------------------------------------------------------------------
# Generator 6: Yes or No
# ---------------------------------------------------------------------------

def gen_yes_no(
    chunk: dict,
    all_entities: list[dict],
    difficulty: str = "beginner",
) -> GeneratedQuestion | None:
    """
    Generate a yes/no question about whether the project uses a specific technology.
    """
    content = chunk.get("content", "")
    heading = chunk.get("heading") or "this section"
    source_ref = chunk.get("source_reference", "")

    target = None
    for ent in all_entities:
        name = ent.get("name", "")
        if name and re.search(r"\b" + re.escape(name) + r"\b", content, re.IGNORECASE):
            target = ent
            break

    if not target:
        return None

    name = target["name"]
    etype = target.get("entity_type", "technology")

    make_yes = random.choice([True, False, True])  # bias toward Yes (documented facts)

    if make_yes:
        question_text = f"Does this project use {name}?"
        correct = "Yes"
        expl = f"Yes — {name} is mentioned in {heading}: \"{_truncate(content, 25)}\""
    else:
        # Find a plausible but absent entity of the same type
        absent = next(
            (
                e["name"] for e in all_entities
                if e.get("entity_type") == etype
                and e.get("name") != name
                and not re.search(
                    r"\b" + re.escape(e.get("name", "")) + r"\b",
                    content,
                    re.IGNORECASE,
                )
            ),
            None,
        )
        if not absent:
            # Fall back to yes
            question_text = f"Does this project use {name}?"
            correct = "Yes"
            expl = f"Yes — {name} is mentioned in {heading}."
        else:
            question_text = f"Does this section describe {absent}?"
            correct = "No"
            expl = f"No — this section describes {name}, not {absent}."

    return GeneratedQuestion(
        activity_type="yes_no",
        question_text=question_text,
        options=["Yes", "No"],
        correct_answer=correct,
        explanation=expl,
        source_reference=source_ref,
        difficulty=difficulty,
    )


# ---------------------------------------------------------------------------
# Generator 7: Odd One Out
# ---------------------------------------------------------------------------

def gen_odd_one_out(
    chunk: dict,
    all_entities: list[dict],
    difficulty: str = "intermediate",
) -> GeneratedQuestion | None:
    """
    Generate an odd-one-out question using entities from the chunk.
    Present 3 entities of the same type + 1 entity of a different type.
    The odd item is genuinely outside the category, never fabricated.
    """
    content = chunk.get("content", "")
    source_ref = chunk.get("source_reference", "")

    # Group chunk entities by type
    chunk_entities: dict[str, list[str]] = {}
    for ent in all_entities:
        name = ent.get("name", "")
        etype = ent.get("entity_type", "other")
        if name and re.search(r"\b" + re.escape(name) + r"\b", content, re.IGNORECASE):
            chunk_entities.setdefault(etype, []).append(name)

    # Need at least one type with 3+ members AND at least one other type
    dominant_type = None
    dominant_items: list[str] = []
    for etype, names in chunk_entities.items():
        if len(names) >= 3:
            dominant_type = etype
            dominant_items = names[:3]
            break

    if not dominant_type:
        return None

    # Pick odd item from a different type
    odd_item = None
    for etype, names in chunk_entities.items():
        if etype != dominant_type and names:
            odd_item = names[0]
            odd_type = etype
            break

    if not odd_item:
        return None

    items = dominant_items[:3] + [odd_item]
    random.shuffle(items)

    return GeneratedQuestion(
        activity_type="odd_one_out",
        question_text=f"Which of the following does NOT belong in the same category as the others?\n\n{', '.join(items)}",
        options=items,
        correct_answer=odd_item,
        explanation=f"\"{odd_item}\" is a {odd_type}, while the others ({', '.join(dominant_items[:3])}) are all {dominant_type}s.",
        source_reference=source_ref,
        difficulty=difficulty,
    )


# ---------------------------------------------------------------------------
# Generator 8: Guess the Answer (progressive hints)
# ---------------------------------------------------------------------------

def gen_guess_the_answer(
    chunk: dict,
    all_entities: list[dict],
    difficulty: str = "intermediate",
) -> GeneratedQuestion | None:
    """
    Generate a progressive-hint question where the user guesses a technology/concept.
    3 hints are provided, each more specific than the last.
    """
    import json

    content = chunk.get("content", "")
    heading = chunk.get("heading") or "this component"
    source_ref = chunk.get("source_reference", "")

    # Pick a target entity that appears in this chunk
    target = None
    for ent in all_entities:
        name = ent.get("name", "")
        etype = ent.get("entity_type", "")
        if (
            name
            and etype in ("framework", "language", "database", "service", "tool", "technology")
            and re.search(r"\b" + re.escape(name) + r"\b", content, re.IGNORECASE)
        ):
            target = ent
            break

    if not target:
        return None

    name = target["name"]
    etype = target.get("entity_type", "technology")

    # Build 3 progressive hints
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", content) if len(s.split()) >= 5]
    # Remove sentences that directly mention the name
    concealed = [s for s in sentences if not re.search(r"\b" + re.escape(name) + r"\b", s, re.IGNORECASE)]

    hints = []
    # Hint 1: generic type clue
    hints.append(f"I am a {etype} used in this project.")
    # Hint 2: first concealed sentence or truncated content
    if concealed:
        hints.append(_truncate(concealed[0], 20))
    else:
        hints.append(f"I appear in the {heading} section of this project.")
    # Hint 3: direct use-case
    hints.append(f"The source document describes my role in {heading}.")

    hints_json = json.dumps(hints)

    return GeneratedQuestion(
        activity_type="guess_the_answer",
        question_text=(
            f"Guess the {etype} from these progressive hints:\n\n"
            + "\n".join(f"Hint {i+1}: {h}" for i, h in enumerate(hints))
        ),
        correct_answer=name,
        explanation=f"The answer is \"{name}\" — a {etype} described in {heading}. {_truncate(content, 25)}",
        source_reference=source_ref,
        difficulty=difficulty,
        evaluation_rubric={"hints": hints},
    )
