from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "PDFMagic OCR API"
    app_version: str = "1.0.0"
    debug: bool = False

    # Tesseract binary path (override on Windows if not in PATH)
    tesseract_cmd: str = "C:\Program Files\Tesseract-OCR\tesseract.exe"

    # Poppler bin directory (override on Windows if not in PATH)
    poppler_path: str | None = None

    # OCR settings
    default_language: str = "jpn"
    ocr_dpi: int = 300

    # Upload limits
    max_upload_size_mb: int = 50

    # CORS
    allowed_origins: list[str] = ["http://localhost:3000"]

    class Config:
        env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()
