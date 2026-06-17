import logging
import shutil
from pathlib import Path

import pytesseract
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes.ocr import router as ocr_router
from app.schemas import HealthResponse

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)
settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "REST API for converting image-based PDFs into searchable text-based PDFs "
        "using Tesseract OCR."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Routers ---
app.include_router(ocr_router)


# --- Health check ---
@app.get("/health", response_model=HealthResponse, tags=["system"])
async def health() -> HealthResponse:
    # Apply the configured path before checking
    if settings.tesseract_cmd:
        pytesseract.pytesseract.tesseract_cmd = settings.tesseract_cmd

    tesseract_ok = False
    try:
        pytesseract.get_tesseract_version()
        tesseract_ok = True
    except Exception:
        # Fall back: check if the binary exists on disk directly
        tesseract_ok = (
            shutil.which("tesseract") is not None
            or (
                settings.tesseract_cmd != "tesseract"
                and Path(settings.tesseract_cmd).is_file()
            )
        )

    return HealthResponse(
        status="ok" if tesseract_ok else "degraded",
        tesseract_available=tesseract_ok,
        version=settings.app_version,
    )
