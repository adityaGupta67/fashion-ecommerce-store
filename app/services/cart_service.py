
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError

from app.models.cart import Cart
from app.models.cart_item import CartItem
from app.models.product_variant import ProductVariant
from app.schemas.cart import CartItemCreate


async def get_or_create_cart(
    db: AsyncSession,
    user_id: int
) -> Cart:
    result = await db.execute(
        select(Cart).where(Cart.user_id == user_id)
    )
    cart = result.scalar_one_or_none()

    if cart is None:
        cart = Cart(user_id=user_id)
        db.add(cart)
        await db.flush()

    return cart


async def add_item_to_cart(
    db: AsyncSession,
    user_id: int,
    item_data: CartItemCreate
) -> CartItem:

    variant_result = await db.execute(
        select(ProductVariant).where(
            ProductVariant.id == item_data.variant_id
        )
    )
    variant = variant_result.scalar_one_or_none()

    if variant is None:
        raise ValueError("Product variant not found")

    cart = await get_or_create_cart(db, user_id)

    item_result = await db.execute(
        select(CartItem).where(
            CartItem.cart_id == cart.id,
            CartItem.variant_id == variant.id
        )
    )
    cart_item = item_result.scalar_one_or_none()

    current_quantity = cart_item.quantity if cart_item else 0
    new_quantity = current_quantity + item_data.quantity

    if new_quantity > variant.stock_quantity:
        raise ValueError("Requested quantity exceeds available stock")

    if cart_item:
        cart_item.quantity = new_quantity
    else:
        cart_item = CartItem(
            cart_id=cart.id,
            variant_id=variant.id,
            quantity=item_data.quantity
        )
        db.add(cart_item)

    try:
        await db.commit()
        await db.refresh(cart_item)
    except IntegrityError:
        await db.rollback()
        raise ValueError("Could not add item to cart")

    return cart_item



async def get_cart_items(
    db: AsyncSession,
    user_id: int
) -> list[CartItem]:

    result = await db.execute(
        select(CartItem)
        .join(Cart, CartItem.cart_id == Cart.id)
        .where(Cart.user_id == user_id)
    )

    return list(result.scalars().all())




async def update_cart_item(
    db: AsyncSession,
    user_id: int,
    item_id: int,
    new_quantity: int
) -> CartItem:

    result = await db.execute(
        select(CartItem)
        .join(Cart, CartItem.cart_id == Cart.id)
        .where(
            CartItem.id == item_id,
            Cart.user_id == user_id
        )
    )

    cart_item = result.scalar_one_or_none()

    if cart_item is None:
        raise ValueError("Cart item not found")

    variant_result = await db.execute(
        select(ProductVariant).where(
            ProductVariant.id == cart_item.variant_id
        )
    )

    variant = variant_result.scalar_one_or_none()

    if variant is None:
        raise ValueError("Product variant not found")

    if new_quantity > variant.stock_quantity:
        raise ValueError("Requested quantity exceeds available stock")

    cart_item.quantity = new_quantity

    await db.commit()
    await db.refresh(cart_item)

    return cart_item




async def remove_cart_item(
    db: AsyncSession,
    user_id: int,
    item_id: int
) -> None:

    result = await db.execute(
        select(CartItem)
        .join(Cart, CartItem.cart_id == Cart.id)
        .where(
            CartItem.id == item_id,
            Cart.user_id == user_id
        )
    )

    cart_item = result.scalar_one_or_none()

    if cart_item is None:
        raise ValueError("Cart item not found")

    await db.delete(cart_item)
    await db.commit()
