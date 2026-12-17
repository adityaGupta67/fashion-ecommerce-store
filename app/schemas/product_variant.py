from pydantic import BaseModel, ConfigDict, Field, model_validator


class ProductVariantCreate(BaseModel):
    product_id: int = Field(gt=0)
    size: str = Field(min_length=1, max_length=20)
    color: str = Field(min_length=1, max_length=50)
    stock_quantity: int = Field(default=0, ge=0)


class ProductVariantUpdate(BaseModel):
    size: str | None = Field(default=None, min_length=1, max_length=20)
    color: str | None = Field(default=None, min_length=1, max_length=50)
    stock_quantity: int | None = Field(default=None, ge=0)

    @model_validator(mode="after")
    def validate_fields(self):
        for field in ("size", "color", "stock_quantity"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class ProductVariantResponse(BaseModel):
    id: int
    product_id: int
    size: str
    color: str
    stock_quantity: int

    model_config = ConfigDict(from_attributes=True)
