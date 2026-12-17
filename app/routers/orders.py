from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.core.dependencies import get_current_user, admin_required
from app.models.user import User
from app.schemas.order import (
    OrderCreate,
    OrderResponse,
    OrderStatusUpdate
)
from app.services.order_service import (
    create_order,
    get_order_by_id,
    get_user_orders,
    get_all_orders,
    get_order_by_id_admin,
    cancel_order,
    update_order_status
)


router = APIRouter()


@router.post(
    "/checkout",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED
)
async def checkout(
    order_data: OrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return await create_order(
            db=db,
            user_id=current_user.id,
            order_data=order_data
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )



# Admin: Retrieve all customer orders
@router.get(
    "/admin/all",
    response_model=list[OrderResponse]
)
async def get_all_customer_orders(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(admin_required)
):
    return await get_all_orders(db=db)


# Admin: Retrieve any customer's order details
@router.get(
    "/admin/{order_id}",
    response_model=OrderResponse
)
async def get_any_order(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(admin_required)
):
    order = await get_order_by_id_admin(
        db=db,
        order_id=order_id
    )

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )

    return order




@router.get("/{order_id}", response_model=OrderResponse)
async def get_my_order(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    order = await get_order_by_id(
        db=db,
        user_id=current_user.id,
        order_id=order_id
    )

    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found"
        )

    return order


@router.get("/", response_model=list[OrderResponse])
async def get_my_orders(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return await get_user_orders(
        db=db,
        user_id=current_user.id
    )


@router.patch(
    "/{order_id}/cancel",
    response_model=OrderResponse
)
async def cancel_my_order(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        return await cancel_order(
            db=db,
            user_id=current_user.id,
            order_id=order_id
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )


@router.patch(
    "/{order_id}/status",
    response_model=OrderResponse
)
async def update_status(
    order_id: int,
    status_data: OrderStatusUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(admin_required)
):
    try:
        return await update_order_status(
            db=db,
            order_id=order_id,
            new_status=status_data.order_status
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )
