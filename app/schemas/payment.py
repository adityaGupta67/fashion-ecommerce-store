from typing import Literal
from pydantic import BaseModel


class MockPaymentRequest(BaseModel):
    result: Literal["success", "failure"]