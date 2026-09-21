import json
import logging
import re
from difflib import SequenceMatcher

from django.conf import settings
from groq import APIConnectionError, APIStatusError, Groq


GROQ_MODEL = getattr(settings, "GROQ_DUPLICATE_MODEL",
                     "llama-3.3-70b-versatile")
logger = logging.getLogger(__name__)


def normalized_text(value):
    return re.sub(r"[^a-z0-9\s]", "", value.lower()).strip()


def lexical_matches(description, matches):
    new_text = normalized_text(description)
    new_words = set(new_text.split())
    similar = []
    for problem, distance in matches:
        old_text = normalized_text(problem.description)
        old_words = set(old_text.split())
        overlap = len(new_words & old_words) / \
            max(1, len(new_words | old_words))
        ratio = SequenceMatcher(None, new_text, old_text).ratio()
        if new_text == old_text or ratio >= 0.82 or overlap >= 0.75:
            similar.append((problem, distance))
    return similar


def find_similar_problems(description, matches):
    """Use Groq to keep only nearby reports describing the same real-world issue."""
    if not matches:
        return []

    lexical = lexical_matches(description, matches)
    logger.info("Duplicate check: %d nearby candidate(s), %d lexical match(es)", len(
        matches), len(lexical))
    api_key = settings.GROQ_AI_API.strip()
    if not api_key:
        logger.warning(
            "Duplicate check skipped: GROQ_AI_API is not configured")
        return lexical

    candidates = [
        {"id": problem.id, "description": problem.description}
        for problem, _ in matches
    ]
    try:
        prompt = {
            "new_report": {"description": description.strip()},
            "nearby_reports": candidates,
            "instruction": (
                "Return a JSON object exactly like {\"similar_ids\":[1,2]}. "
                "Include an ID only when the nearby report describes the same underlying civic issue, "
                "not merely the same category or location. An empty array is valid."
            ),
        }
        client = Groq(api_key=api_key, timeout=8)
        response = client.chat.completions.create(
            model=GROQ_MODEL,
            temperature=0,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": "You classify duplicate civic reports. Output JSON only."},
                {"role": "user", "content": json.dumps(prompt)},
            ],
        )
        content = response.choices[0].message.content
        if not isinstance(content, str):
            raise ValueError("Groq returned a non-text message")
        content = content.strip()
        if content.startswith("```"):
            content = content.split("\n", 1)[1].rsplit("```", 1)[0].strip()
        result = json.loads(content)
        similar_ids = result.get("similar_ids", [])
        if not isinstance(similar_ids, list):
            raise ValueError("Groq returned an invalid similar_ids value")
    except APIStatusError as error:
        logger.warning(
            "Groq duplicate check returned HTTP %s: %s; using lexical fallback",
            error.status_code,
            str(error)[:500],
        )
        return lexical
    except (APIConnectionError, TimeoutError, KeyError, IndexError, TypeError, ValueError, json.JSONDecodeError) as error:
        logger.warning(
            "Groq duplicate check failed; using lexical fallback: %s", error)
        return lexical
    except Exception as error:
        logger.warning(
            "Groq duplicate check failed; using lexical fallback: %s", error)
        return lexical

    valid_ids = {problem.id for problem, _ in matches}
    selected_ids = {int(problem_id)
                    for problem_id in similar_ids if str(problem_id).isdigit()}
    ai_matches = [(problem, distance) for problem,
                  distance in matches if problem.id in selected_ids & valid_ids]
    logger.info("Groq duplicate check returned %d match(es)", len(ai_matches))
    return ai_matches
