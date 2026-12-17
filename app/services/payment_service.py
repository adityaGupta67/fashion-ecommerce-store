from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.order import Order
from app.schemas import order


async def process_mock_payment(
    db: AsyncSession,
    order_id: int,
    user_id: int,
    payment_result: str
) -> Order:
    try:
        # 1. Find the order belonging to this user and lock it.
        result = await db.execute(
            select(Order)
            .where(
                Order.id == order_id,
                Order.user_id == user_id
            )
            .with_for_update()
        )

        order = result.scalar_one_or_none()

        if order is None:
            raise ValueError("Order not found")

        # 2. Only online orders can use mock online payment.
        if order.payment_method != "online":
            raise ValueError("This order does not support online payment")

        # 3. Prevent duplicate successful payments.
        if order.payment_status == "paid":
            raise ValueError("Order has already been paid")
        print("DEBUG payment_result:", repr(payment_result))
        print("DEBUG current payment_status:", repr(order.payment_status))

        # 4. Update payment status.
        if payment_result == "success":
            order.payment_status = "paid"
        elif payment_result == "failure":
            order.payment_status = "failed"
        else:
            raise ValueError("Invalid payment result")

        await db.commit()

        # 5. Reload order with items for the API response.
        updated_result = await db.execute(
            select(Order)
            .options(selectinload(Order.items))
            .where(Order.id == order_id)
        )

        return updated_result.scalar_one()

    except Exception:
        await db.rollback()
        raise
