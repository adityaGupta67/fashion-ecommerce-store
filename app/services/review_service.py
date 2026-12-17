from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.review import Review
from app.models.product import Product
from app.models.user import User
from app.schemas.review import ReviewCreate


async def add_product_review(db, user_id, review_data):
    result = await db.execute(
        select(Product).where(Product.id == review_data.product_id)
    )
    product = result.scalar_one_or_none()

    if product is None:
        raise ValueError("Product not found")

    review = Review(
        user_id=user_id,
        product_id=review_data.product_id,
        rating=review_data.rating,
        comment=review_data.comment
    )

    db.add(review)
    await db.commit()
    await db.refresh(review)

    return review


async def get_product_reviews(db: AsyncSession, product_id: int):
    product_result = await db.execute(
        select(Product).where(Product.id == product_id)
    )

    product = product_result.scalar_one_or_none()

    if product is None:
        raise ValueError("Product not found")

    result = await db.execute(
        select(
            Review,
            User.full_name.label("user_name")
        )
        .join(User, Review.user_id == User.id)
        .where(Review.product_id == product_id)
        .order_by(Review.created_at.desc())
    )

    reviews = []

    for review, user_name in result.all():
        review_data = {
            "id": review.id,
            "user_id": review.user_id,
            "user_name": user_name,
            "product_id": review.product_id,
            "rating": review.rating,
            "comment": review.comment,
            "created_at": review.created_at
        }
        reviews.append(review_data)

    return reviews