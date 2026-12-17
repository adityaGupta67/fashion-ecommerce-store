from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field



class SizeRecommendationCreate(BaseModel):
    chest: float = Field(ge=30, le=160)
    waist: float = Field(ge=25, le=150)
    height: float = Field(ge=50, le=230)
    weight: float = Field(ge=2, le=250)



class SizeRecommendationResponse(BaseModel):
    id: int
    user_id: int
    chest: float
    waist: float
    height: float
    weight: float
    recommended_size: str
    fit_warning: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
