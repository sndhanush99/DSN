import os

from dotenv import load_dotenv
from google import genai


def main() -> None:
    load_dotenv()

    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not api_key:
        raise SystemExit("GEMINI_API_KEY is missing.")

    client = genai.Client(api_key=api_key)

    try:
        models = list(client.models.list())

        print("\n=== GENERATION MODELS ===")

        for model in models:
            if "generateContent" in (model.supported_actions or []):
                print(model.name)

        print("\n=== EMBEDDING MODELS ===")

        for model in models:
            if "embedContent" in (model.supported_actions or []):
                print(model.name)

        print("\n=== VERIFICATION SUMMARY ===")
        print(f"Total models discovered: {len(models)}")
        print("Gemini model discovery: PASS")

    except Exception as error:
        print(f"Discovery failed: {type(error).__name__}")
        raise SystemExit(1) from None

    finally:
        client.close()


if __name__ == "__main__":
    main()
