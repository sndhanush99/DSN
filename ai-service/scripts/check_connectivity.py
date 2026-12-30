from app.clients.gemini import create_gemini_client
from app.clients.supabase import create_supabase_client
from app.core.config import get_settings


def main() -> None:
    settings = get_settings()

    print("=== GEMINI CONNECTIVITY ===")

    client = create_gemini_client(settings)

    try:
        for name in (
            settings.gemini_generation_model,
            settings.gemini_embedding_model,
        ):
            client.models.get(model=name)
            print(f"{name}: PASS")
    finally:
        client.close()

    print("\n=== SUPABASE CONNECTIVITY ===")

    supabase = create_supabase_client(settings)

    tables = (
        "profiles",
        "profile_identities",
        "projects",
        "project_media",
        "skill_categories",
        "skills",
        "timeline_entries",
    )

    for table in tables:
        response = supabase.table(table).select("id").limit(1).execute()

        if not response.data:
            raise RuntimeError(f"No readable records in {table}")

        print(f"{table}: PASS")

    print("\nProvider connectivity: PASS")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Connectivity failed: {type(error).__name__}")
        raise SystemExit(1) from None
