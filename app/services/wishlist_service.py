from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from app.models.wishlist import Wishlist
from app.models.product import Product
from app.schemas.wishlist import WishlistCreate


async def add_to_wishlist(
    db: AsyncSession,
    user_id: int,
    wishlist_data: WishlistCreate
):
    # Check whether the product exists
    product_result = await db.execute(
        select(Product).where(
            Product.id == wishlist_data.product_id
        )
    )

    product = product_result.scalar_one_or_none()

    if product is None:
        raise ValueError("Product not found")

    # Check whether the product is already in the wishlist
    existing_result = await db.execute(
        select(Wishlist).where(
            Wishlist.user_id == user_id,
            Wishlist.product_id == wishlist_data.product_id
        )
    )

    existing_item = existing_result.scalar_one_or_none()

    if existing_item:
        raise ValueError("Product already exists in wishlist")

    wishlist_item = Wishlist(
        user_id=user_id,
        product_id=wishlist_data.product_id
    )

    try:
        db.add(wishlist_item)
        await db.commit()
        await db.refresh(wishlist_item)

        return wishlist_item

    except IntegrityError:
        await db.rollback()
        raise ValueError("Unable to add product to wishlist")




async def get_user_wishlist(
    db: AsyncSession,
    user_id: int
):
    result = await db.execute(
        select(Wishlist).where(
            Wishlist.user_id == user_id
        ).order_by(Wishlist.created_at.desc())
    )

    return result.scalars().all()


async def remove_from_wishlist(
    db: AsyncSession,
    user_id: int,
    wishlist_id: int
):
    result = await db.execute(
        select(Wishlist).where(
            Wishlist.id == wishlist_id,
            Wishlist.user_id == user_id
        )
    )

    wishlist_item = result.scalar_one_or_none()

    if wishlist_item is None:
        raise ValueError("Wishlist item not found")

    await db.delete(wishlist_item)
    await db.commit()

    return True
