from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field, ConfigDict


class OrderCreate(BaseModel):
    shipping_address: str = Field(
        min_length=10,
        max_length=500
    )
    payment_method: str = Field(
        pattern="^(cod|online)$"
    )


class OrderStatusUpdate(BaseModel):
    order_status: Literal[
        "confirmed",
        "shipped",
        "delivered"
    ]


class OrderItemResponse(BaseModel):
    id: int
    variant_id: int
    quantity: int
    unit_price: Decimal

    model_config = ConfigDict(from_attributes=True)


class OrderResponse(BaseModel):
    id: int
    total_amount: Decimal
    shipping_address: str
    payment_method: str
    payment_status: str
    order_status: str
    items: list[OrderItemResponse]

    model_config = ConfigDict(from_attributes=True)
