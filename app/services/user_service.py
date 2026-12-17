from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from app.models.user import User
from app.schemas.user import UserRegister
from app.core.security import hash_password
from app.core.security import verify_password, create_access_token


async def get_user_by_email(
    db: AsyncSession,
    email: str
) -> User | None:
    result = await db.execute(
        select(User).where(User.email == email)
    )
    return result.scalar_one_or_none()


async def register_user(
    db: AsyncSession,
    user_data: UserRegister
) -> User:
    existing_user = await get_user_by_email(db, user_data.email)

    if existing_user:
        raise ValueError("Email is already registered")

    user = User(
        full_name=user_data.full_name,
        email=user_data.email,
        hashed_password=hash_password(user_data.password)
    )

    db.add(user)

    try:
        await db.commit()
        await db.refresh(user)
    except IntegrityError:
        await db.rollback()
        raise ValueError("Email is already registered")

    return user



async def login_user(
    db: AsyncSession,
    email: str,
    password: str
) -> str:
    user = await get_user_by_email(db, email)

    if not user or not verify_password(password, user.hashed_password):
        raise ValueError("Invalid email or password")

    if not user.is_active:
        raise ValueError("User account is inactive")

    access_token = create_access_token(
        data={"sub": str(user.id)}
    )

    return access_token

