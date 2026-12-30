import math
import os
from pathlib import Path
from time import perf_counter

from dotenv import load_dotenv
from google import genai
from google.genai import types

GENERATION_MODEL = "gemini-3.5-flash-lite"
EMBEDDING_MODEL = "gemini-embedding-2"
EMBEDDING_DIMENSIONS = 768

ENV_FILE = Path(__file__).resolve().parents[1] / ".env"


def main() -> None:
    load_dotenv(ENV_FILE)

    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not api_key:
        raise SystemExit("GEMINI_API_KEY is missing.")

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=30000),
    )

    try:
        print("\n=== GENERATION MODEL TEST ===")
        print(f"Model: {GENERATION_MODEL}")

        started = perf_counter()

        response = client.models.generate_content(
            model=GENERATION_MODEL,
            contents="Reply with exactly: DSN AI READY",
            config=types.GenerateContentConfig(
                temperature=0.2,
                max_output_tokens=128,
            ),
        )

        answer = (response.text or "").strip()

        if not answer:
            raise ValueError("Empty generation response.")

        if answer != "DSN AI READY":
            raise ValueError("Unexpected generation response.")

        print(f"Response: {answer}")
        print(f"Duration: {perf_counter() - started:.2f}s")
        print("Text generation: PASS")

        print("\n=== EMBEDDING MODEL TEST ===")
        print(f"Model: {EMBEDDING_MODEL}")

        started = perf_counter()

        result = client.models.embed_content(
            model=EMBEDDING_MODEL,
            contents="A software developer builds reliable applications.",
            config=types.EmbedContentConfig(
                output_dimensionality=EMBEDDING_DIMENSIONS,
            ),
        )

        embeddings = result.embeddings or []

        if len(embeddings) != 1:
            raise ValueError("Unexpected embedding count.")

        values = embeddings[0].values or []

        if len(values) != EMBEDDING_DIMENSIONS:
            raise ValueError("Unexpected embedding dimensions.")

        if not all(math.isfinite(value) for value in values):
            raise ValueError("Embedding contains invalid values.")

        norm = math.sqrt(sum(value * value for value in values))

        if not math.isclose(norm, 1.0, rel_tol=0.001):
            raise ValueError("Embedding normalization check failed.")

        print(f"Dimensions: {len(values)}")
        print(f"Vector norm: {norm:.6f}")
        print(f"Duration: {perf_counter() - started:.2f}s")
        print("Embedding dimensions: PASS")
        print("Embedding finite values: PASS")
        print("Embedding normalization: PASS")

        print("\n=== FINAL MODEL VERIFICATION ===")
        print("Gemini generation: PASS")
        print("Gemini embeddings: PASS")
        print("Gemini model validation: PASS")

    except Exception as error:
        print(f"Validation failed: {type(error).__name__}")

        status = getattr(error, "code", None)

        if isinstance(status, int):
            print(f"Provider status code: {status}")

        raise SystemExit(1) from None

    finally:
        client.close()


if __name__ == "__main__":
    main()
