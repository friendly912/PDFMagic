from pydantic import BaseModel, Field
from typing import Literal


class PageResult(BaseModel):
    page_number: int
    text: str
    word_count: int
    confidence: float = Field(ge=0.0, le=100.0)


class OCRResponse(BaseModel):
    job_id: str
    filename: str
    total_pages: int
    pages: list[PageResult]
    full_text: str
    language: str
    download_url: str


class OCRErrorResponse(BaseModel):
    error: str
    detail: str | None = None


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    tesseract_available: bool
    version: str
