#!/usr/bin/env python
"""Small smoke test for the Groq API used by the backend.

Run from the backend directory:
    venv\\Scripts\\python.exe test_groq.py
    venv\\Scripts\\python.exe test_groq.py "What is a pothole?"
"""

import os
import sys


os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from django import setup  # noqa: E402

setup()

from django.conf import settings  # noqa: E402
from groq import APIConnectionError, APIStatusError, Groq  # noqa: E402


DEFAULT_QUESTION = "Explain in one short sentence why clean streets matter."


def main():
    api_key = settings.GROQ_AI_API.strip()
    model = getattr(settings, "GROQ_DUPLICATE_MODEL",
                    "llama-3.3-70b-versatile")
    question = " ".join(sys.argv[1:]).strip() or DEFAULT_QUESTION

    if not api_key:
        print("ERROR: GROQ_AI_API is missing from backend/.env")
        return 1
    print(f"Testing Groq model: {model}")
    print(f"Question: {question}")
    try:
        client = Groq(api_key=api_key, timeout=20)
        response = client.chat.completions.create(
            model=model,
            temperature=0.2,
            messages=[{"role": "user", "content": question}],
        )
        answer = response.choices[0].message.content
    except APIStatusError as error:
        print(f"ERROR: Groq returned HTTP {error.status_code}")
        print(str(error)[:1000])
        return 1
    except (APIConnectionError, TimeoutError) as error:
        print(f"ERROR: Could not reach Groq: {error}")
        return 1
    except (IndexError, TypeError, AttributeError) as error:
        print(f"ERROR: Groq returned an unexpected response: {error}")
        return 1

    print("AI response:")
    print(answer)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
