from pydantic import BaseModel, Field, ConfigDict


class CartItemCreate(BaseModel):
    variant_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class CartItemResponse(BaseModel):
    id: int
    cart_id: int
    variant_id: int
    quantity: int

    model_config = ConfigDict(from_attributes=True)


class CartItemUpdate(BaseModel):
    quantity: int = Field(gt=0)