import sys, asyncio
sys.path.insert(0, '.')

async def main():
    from app.core.config import get_settings
    s = get_settings()
    print(f"DATABASE_URL starts with: {s.database_url[:40]}...")
    print(f"AUTH0_DOMAIN: {s.auth0_domain}")
    print(f"SUPABASE_URL: {s.supabase_url}")

    # Test DB connection
    from app.core.database import engine, init_db
    from app.models import user, source, quiz, knowledge, onboarding  # noqa
    try:
        await init_db()
        print("DB connection OK — tables created/verified")
    except Exception as e:
        print(f"DB error: {e}")

    await engine.dispose()

asyncio.run(main())
