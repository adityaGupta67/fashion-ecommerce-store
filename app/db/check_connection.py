
import asyncio
from sqlalchemy import text
from app.db.session import engine


async def check_connection():
    print("Checking MySQL connection...")

    try:
        async with engine.connect() as connection:
            result = await connection.execute(text("SELECT 1"))
            print("MySQL connected successfully!")
            print("Query result:", result.scalar())

    except Exception as error:
        print("Database connection failed!")
        print(repr(error))

    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(check_connection())
