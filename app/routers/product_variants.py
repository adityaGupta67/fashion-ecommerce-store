from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.schemas.product_variant import (
    ProductVariantCreate,
    ProductVariantUpdate,
    ProductVariantResponse
)
from app.services import product_variant_service

router = APIRouter()


@router.post(
    "/",
    response_model=ProductVariantResponse,
    status_code=status.HTTP_201_CREATED
)
async def create_variant(
    variant_data: ProductVariantCreate,
    db: AsyncSession = Depends(get_db)
):
    try:
        return await product_variant_service.create_variant(db, variant_data)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.get("/", response_model=list[ProductVariantResponse])
async def get_variants(
    product_id: int | None = None,
    db: AsyncSession = Depends(get_db)
):
    return await product_variant_service.get_variants(db, product_id)


@router.get("/{variant_id}", response_model=ProductVariantResponse)
async def get_variant(
    variant_id: int,
    db: AsyncSession = Depends(get_db)
):
    variant = await product_variant_service.get_variant_by_id(db, variant_id)

    if variant is None:
        raise HTTPException(status_code=404, detail="Variant not found")

    return variant


@router.patch("/{variant_id}", response_model=ProductVariantResponse)
async def update_variant(
    variant_id: int,
    variant_data: ProductVariantUpdate,
    db: AsyncSession = Depends(get_db)
):
    variant = await product_variant_service.get_variant_by_id(db, variant_id)

    if variant is None:
        raise HTTPException(status_code=404, detail="Variant not found")

    try:
        return await product_variant_service.update_variant(
            db, variant, variant_data
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@router.delete(
    "/{variant_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
async def delete_variant(
    variant_id: int,
    db: AsyncSession = Depends(get_db)
):
    variant = await product_variant_service.get_variant_by_id(db, variant_id)

    if variant is None:
        raise HTTPException(status_code=404, detail="Variant not found")

    await product_variant_service.delete_variant(db, variant)
