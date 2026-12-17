from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.wishlist import (
    WishlistCreate,
    WishlistResponse
)
from app.services.wishlist_service import (
    add_to_wishlist,
    get_user_wishlist,
    remove_from_wishlist
)

router = APIRouter()


@router.post(
    "/",
    response_model=WishlistResponse,
    status_code=status.HTTP_201_CREATED
)
async def add_wishlist_item(
    wishlist_data: WishlistCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return await add_to_wishlist(
            db=db,
            user_id=current_user.id,
            wishlist_data=wishlist_data
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )


@router.get(
    "/",
    response_model=list[WishlistResponse]
)
async def get_wishlist(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return await get_user_wishlist(
        db=db,
        user_id=current_user.id
    )


@router.delete(
    "/{wishlist_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
async def delete_wishlist_item(
    wishlist_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        await remove_from_wishlist(
            db=db,
            user_id=current_user.id,
            wishlist_id=wishlist_id
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error)
        )
