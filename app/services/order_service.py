from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.cart import Cart
from app.models.cart_item import CartItem
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.models.order import Order
from app.models.order_item import OrderItem
from app.schemas.order import OrderCreate


async def create_order(
    db: AsyncSession,
    user_id: int,
    order_data: OrderCreate
) -> Order:
    try:
        # 1. Find and lock the user's cart.
        cart_result = await db.execute(
            select(Cart)
            .where(Cart.user_id == user_id)
            .with_for_update()
        )

        cart = cart_result.scalar_one_or_none()

        if cart is None:
            raise ValueError("Cart not found")

        # 2. Retrieve cart items.
        items_result = await db.execute(
            select(CartItem)
            .where(CartItem.cart_id == cart.id)
        )

        cart_items = list(items_result.scalars().all())

        if not cart_items:
            raise ValueError("Your cart is empty")

        total_amount = Decimal("0.00")
        order_items = []
        inventory_updates = []
        product_quantities = {}

        # 3. Validate variants, products and calculate total.
        for cart_item in cart_items:
            variant_result = await db.execute(
                select(ProductVariant)
                .where(ProductVariant.id == cart_item.variant_id)
                .with_for_update()
            )

            variant = variant_result.scalar_one_or_none()

            if variant is None:
                raise ValueError("Product variant not found")

            if cart_item.quantity > variant.stock_quantity:
                raise ValueError(
                    f"Insufficient stock for variant {variant.id}"
                )

            product_result = await db.execute(
                select(Product)
                .where(Product.id == variant.product_id)
                .with_for_update()
            )

            product = product_result.scalar_one_or_none()

            if product is None:
                raise ValueError("Product not found")

            product_quantities[product.id] = (
                product_quantities.get(product.id, 0)
                + cart_item.quantity
            )

            unit_price = product.price
            total_amount += unit_price * cart_item.quantity

            order_items.append(
                OrderItem(
                    variant_id=variant.id,
                    quantity=cart_item.quantity,
                    unit_price=unit_price
                )
            )

            inventory_updates.append(
                (variant, product, cart_item.quantity)
            )

        # 4. Validate total quantity against product stock.
        products = {
            product.id: product
            for _, product, _ in inventory_updates
        }

        for product_id, quantity in product_quantities.items():
            product = products[product_id]

            if quantity > product.stock_quantity:
                raise ValueError(
                    f"Insufficient product stock for {product.name}"
                )

        # 5. Create the order.
        order = Order(
            user_id=user_id,
            total_amount=total_amount,
            shipping_address=order_data.shipping_address,
            payment_method=order_data.payment_method,
            payment_status="pending",
            order_status="pending"
        )

        db.add(order)
        await db.flush()

        # 6. Attach order items and update inventory.
        for order_item in order_items:
            order_item.order_id = order.id
            db.add(order_item)

        for variant, product, quantity in inventory_updates:
            variant.stock_quantity -= quantity
            product.stock_quantity -= quantity

        # 7. Clear the cart.
        for cart_item in cart_items:
            await db.delete(cart_item)

        # 8. Commit transaction.
        await db.commit()

        # 9. Reload order with its items.
        result = await db.execute(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.id == order.id)
        )

        return result.scalar_one()

    except Exception:
        await db.rollback()
        raise


async def get_order_by_id(
    db: AsyncSession,
    order_id: int,
    user_id: int
) -> Order | None:
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.id == order_id,
            Order.user_id == user_id
        )
    )

    return result.scalar_one_or_none()


async def get_user_orders(
    db: AsyncSession,
    user_id: int
) -> list[Order]:
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.user_id == user_id)
        .order_by(Order.created_at.desc())
    )

    return list(result.scalars().all())


async def cancel_order(
    db: AsyncSession,
    order_id: int,
    user_id: int
) -> Order:
    try:
        # 1. Find and lock the user's order.
        result = await db.execute(
            select(Order)
            .options(selectinload(Order.items))
            .where(
                Order.id == order_id,
                Order.user_id == user_id
            )
            .with_for_update()
        )

        order = result.scalar_one_or_none()

        if order is None:
            raise ValueError("Order not found")

        # 2. Prevent cancellation of paid orders without a refund.
        if order.payment_status == "paid":
            raise ValueError(
                "Paid orders cannot be cancelled without processing a refund"
            )

        # 3. Only pending and confirmed orders can be cancelled.
        if order.order_status not in ["pending", "confirmed"]:
            raise ValueError("This order cannot be cancelled")

        # 4. Restore inventory.
        for order_item in order.items:
            variant_result = await db.execute(
                select(ProductVariant)
                .where(ProductVariant.id == order_item.variant_id)
                .with_for_update()
            )

            variant = variant_result.scalar_one_or_none()

            if variant is None:
                raise ValueError(
                    f"Product variant {order_item.variant_id} not found"
                )

            product_result = await db.execute(
                select(Product)
                .where(Product.id == variant.product_id)
                .with_for_update()
            )

            product = product_result.scalar_one_or_none()

            if product is None:
                raise ValueError("Product not found")

            variant.stock_quantity += order_item.quantity
            product.stock_quantity += order_item.quantity

        # 5. Update order status.
        order.order_status = "cancelled"

        await db.commit()

        # 6. Reload order with its items.
        updated_result = await db.execute(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.id == order_id)
        )

        return updated_result.scalar_one()

    except Exception:
        await db.rollback()
        raise

async def update_order_status(
    db: AsyncSession,
    order_id: int,
    new_status: str
) -> Order:
    try:
        # 1. Find and lock the order.
        result = await db.execute(
            select(Order)
            .where(Order.id == order_id)
            .with_for_update()
        )

        order = result.scalar_one_or_none()

        if order is None:
            raise ValueError("Order not found")

        # 2. Validate status transitions.
        valid_transitions = {
            "pending": ["confirmed"],
            "confirmed": ["shipped"],
            "shipped": ["delivered"],
            "delivered": [],
            "cancelled": []
        }

        allowed_statuses = valid_transitions.get(
            order.order_status, []
        )

        if new_status not in allowed_statuses:
            raise ValueError(
                f"Cannot change order status from "
                f"{order.order_status} to {new_status}"
            )

        # 3. Update status.
        order.order_status = new_status

        await db.commit()

        # 4. Reload order with items to prevent MissingGreenlet.
        updated_result = await db.execute(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.id == order_id)
        )

        return updated_result.scalar_one()

    except Exception:
        await db.rollback()
        raise






async def get_all_orders(
    db: AsyncSession
) -> list[Order]:
    """Retrieve all customer orders for admin."""
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .order_by(Order.created_at.desc())
    )

    return list(result.scalars().all())


async def get_order_by_id_admin(
    db: AsyncSession,
    order_id: int
) -> Order | None:
    """Retrieve any customer's order by ID for admin."""
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.id == order_id)
    )

    return result.scalar_one_or_none()
