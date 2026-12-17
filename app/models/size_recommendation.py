from datetime import datetime, timezone
from sqlalchemy import Integer, Float, String, DateTime, ForeignKey,Text
from sqlalchemy.orm import Mapped, mapped_column
from app.db.base import Base



class SizeRecommendation(Base):
    __tablename__ = "size_recommendations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    chest: Mapped[float] = mapped_column(Float, nullable=False)
    waist: Mapped[float] = mapped_column(Float, nullable=False)
    height: Mapped[float] = mapped_column(Float, nullable=False)
    weight: Mapped[float] = mapped_column(Float, nullable=False)
    recommended_size: Mapped[str] = mapped_column(String(20), nullable=False)
    fit_warning: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )