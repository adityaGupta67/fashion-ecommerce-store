from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.payment import MockPaymentRequest
from app.schemas.order import OrderResponse
from app.services.payment_service import process_mock_payment

router = APIRouter()


@router.post("/{order_id}/mock", response_model=OrderResponse)
async def mock_payment(
    order_id: int,
    payment_data: MockPaymentRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    print("ROUTER received payment result:", repr(payment_data.result))

    try:
        return await process_mock_payment(
            db=db,
            order_id=order_id,
            user_id=current_user.id,
            payment_result=payment_data.result
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
