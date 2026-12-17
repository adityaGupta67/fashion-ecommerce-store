from sqlalchemy import select
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate


async def create_product(
    db: AsyncSession,
    product_data: ProductCreate
) -> Product:
    product = Product(**product_data.model_dump())

    db.add(product)

    try:
        await db.commit()
        await db.refresh(product)
    except IntegrityError:
        await db.rollback()
        raise ValueError("Invalid category or product data")

    return product



async def get_products(
    db: AsyncSession,
    search: str | None = None,
    category_id: int | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None
) -> list[Product]:

    query = select(Product)

    if search:
        query = query.where(
            Product.name.ilike(f"%{search}%")
        )

    if category_id is not None:
        query = query.where(Product.category_id == category_id)

    if min_price is not None:
        query = query.where(Product.price >= min_price)

    if max_price is not None:
        query = query.where(Product.price <= max_price)

    result = await db.execute(query)

    products = list(result.scalars().all())

    return products


async def update_product(
    db: AsyncSession,
    product: Product,
    product_data: ProductUpdate
) -> Product:
    update_data = product_data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(product, field, value)

    try:
        await db.commit()
        await db.refresh(product)
    except IntegrityError:
        await db.rollback()
        raise ValueError("Invalid category or product data")

    return product


async def delete_product(
    db: AsyncSession,
    product: Product
) -> None:
    await db.delete(product)
    await db.commit()



async def get_product_by_id(
    db: AsyncSession,
    product_id: int
) -> Product | None:
    result = await db.execute(
        select(Product).where(Product.id == product_id)
    )

    return result.scalar_one_or_none()
