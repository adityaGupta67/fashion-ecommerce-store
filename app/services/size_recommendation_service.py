from sqlalchemy.ext.asyncio import AsyncSession

from app.models.size_recommendation import SizeRecommendation
from app.schemas.size_recommendation import SizeRecommendationCreate



def recommend_size(chest: float, waist: float) -> tuple[str, str | None]:
    size_chart = {
        "S": {"chest": (86, 91), "waist": (71, 76)},
        "M": {"chest": (92, 97), "waist": (77, 82)},
        "L": {"chest": (98, 103), "waist": (83, 88)},
        "XL": {"chest": (104, 109), "waist": (89, 94)},
        "XXL": {"chest": (110, 116), "waist": (95, 100)},
    }

    for size, measurements in size_chart.items():
        chest_min, chest_max = measurements["chest"]
        waist_min, waist_max = measurements["waist"]

        if (
            chest_min <= chest <= chest_max
            and waist_min <= waist <= waist_max
        ):
            return size, None

    return (
        "Consult size chart",
        "Chest and waist measurements fall outside the same size range."
    )



async def create_size_recommendation(
    db: AsyncSession,
    user_id: int,
    measurement_data: SizeRecommendationCreate
):
    recommended_size, fit_warning = recommend_size(
        measurement_data.chest,
        measurement_data.waist
    )

    recommendation = SizeRecommendation(
        user_id=user_id,
        chest=measurement_data.chest,
        waist=measurement_data.waist,
        height=measurement_data.height,
        weight=measurement_data.weight,
        recommended_size=recommended_size,
        fit_warning=fit_warning
    )

    db.add(recommendation)

    await db.commit()
    await db.refresh(recommendation)

    return recommendation
