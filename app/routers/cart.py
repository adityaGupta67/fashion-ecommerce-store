from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.cart import CartItemCreate, CartItemResponse,CartItemUpdate
from app.services.cart_service import (
    add_item_to_cart,
    get_cart_items,update_cart_item,remove_cart_item
)




router = APIRouter()


@router.post(
    "/items",
    response_model=CartItemResponse,
    status_code=status.HTTP_201_CREATED
)
async def add_cart_item(
    item_data: CartItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return await add_item_to_cart(
            db=db,
            user_id=current_user.id,
            item_data=item_data
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )


@router.get("/items", response_model=list[CartItemResponse])
async def get_my_cart(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return await get_cart_items(
        db=db,
        user_id=current_user.id
    )




@router.patch("/items/{item_id}", response_model=CartItemResponse)
async def update_my_cart_item(
    item_id: int,
    item_data: CartItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return await update_cart_item(
            db=db,
            user_id=current_user.id,
            item_id=item_id,
            new_quantity=item_data.quantity
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )




@router.delete(
    "/items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
async def delete_my_cart_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        await remove_cart_item(
            db=db,
            user_id=current_user.id,
            item_id=item_id
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error)
        )
