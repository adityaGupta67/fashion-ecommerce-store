from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from app.models.product_variant import ProductVariant
from app.schemas.product_variant import (
    ProductVariantCreate,
    ProductVariantUpdate
)


async def create_variant(
    db: AsyncSession,
    variant_data: ProductVariantCreate
) -> ProductVariant:
    variant = ProductVariant(**variant_data.model_dump())

    db.add(variant)

    try:
        await db.commit()
        await db.refresh(variant)
    except IntegrityError:
        await db.rollback()
        raise ValueError(
            "Invalid product ID or this size/color combination already exists"
        )

    return variant


async def get_variants(
    db: AsyncSession,
    product_id: int | None = None
) -> list[ProductVariant]:
    query = select(ProductVariant)

    if product_id is not None:
        query = query.where(ProductVariant.product_id == product_id)

    result = await db.execute(query)
    return list(result.scalars().all())


async def get_variant_by_id(
    db: AsyncSession,
    variant_id: int
) -> ProductVariant | None:
    result = await db.execute(
        select(ProductVariant).where(ProductVariant.id == variant_id)
    )
    return result.scalar_one_or_none()


async def update_variant(
    db: AsyncSession,
    variant: ProductVariant,
    variant_data: ProductVariantUpdate
) -> ProductVariant:
    update_data = variant_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(variant, field, value)

    try:
        await db.commit()
        await db.refresh(variant)
    except IntegrityError:
        await db.rollback()
        raise ValueError(
            "This size/color combination already exists for the product"
        )

    return variant


async def delete_variant(
    db: AsyncSession,
    variant: ProductVariant
) -> None:
    await db.delete(variant)
    await db.commit()
