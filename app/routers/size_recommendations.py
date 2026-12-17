
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.size_recommendation import (
    SizeRecommendationCreate,
    SizeRecommendationResponse
)
from app.services.size_recommendation_service import (
    create_size_recommendation
)

router = APIRouter()


@router.post(
    "/",
    response_model=SizeRecommendationResponse,
    status_code=status.HTTP_201_CREATED
)
async def recommend_product_size(
    measurement_data: SizeRecommendationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return await create_size_recommendation(
        db=db,
        user_id=current_user.id,
        measurement_data=measurement_data
    )
