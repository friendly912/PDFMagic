import uuid
import logging
from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, Request
from fastapi.responses import Response

from app.config import get_settings
from app.ocr import process_pdf
from app.schemas import OCRResponse, PageResult
from app.storage import save_job, get_job

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ocr", tags=["ocr"])
settings = get_settings()

_MAX_BYTES = settings.max_upload_size_mb * 1024 * 1024

# Supported Tesseract language codes (subset — extend as needed)
SUPPORTED_LANGUAGES = {
    "eng": "English",
    "fra": "French",
    "deu": "German",
    "spa": "Spanish",
    "ita": "Italian",
    "por": "Portuguese",
    "chi_sim": "Chinese (Simplified)",
    "chi_tra": "Chinese (Traditional)",
    "jpn": "Japanese",
    "kor": "Korean",
    "ara": "Arabic",
    "rus": "Russian",
}


@router.post("/process", response_model=OCRResponse, summary="Upload a PDF and run OCR")
async def process_ocr(
    request: Request,
    file: Annotated[UploadFile, File(description="Image-based PDF to process")],
    language: Annotated[str, Form(description="Tesseract language code")] = "eng",
) -> OCRResponse:
    # --- Validate language ---
    if language not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=422,
            detail=f"Unsupported language '{language}'. Supported: {list(SUPPORTED_LANGUAGES.keys())}",
        )

    # --- Validate content type ---
    if file.content_type not in ("application/pdf", "application/octet-stream"):
        raise HTTPException(
            status_code=422,
            detail="Only PDF files are accepted.",
        )

    # --- Read and size-check ---
    pdf_bytes = await file.read()
    if len(pdf_bytes) > _MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds the {settings.max_upload_size_mb} MB limit.",
        )

    if len(pdf_bytes) < 5 or pdf_bytes[:4] != b"%PDF":
        raise HTTPException(status_code=422, detail="Uploaded file does not appear to be a valid PDF.")

    # --- Run OCR pipeline ---
    try:
        page_results, searchable_pdf = process_pdf(
            pdf_bytes=pdf_bytes,
            filename=file.filename or "upload.pdf",
            language=language,
        )
    except Exception as exc:
        logger.exception("OCR processing failed")
        raise HTTPException(status_code=500, detail=f"OCR processing failed: {exc}") from exc

    # --- Persist result and build response ---
    job_id = str(uuid.uuid4())
    save_job(job_id=job_id, filename=file.filename or "upload.pdf", pdf_bytes=searchable_pdf)

    full_text = "\n\n--- Page Break ---\n\n".join(p.text for p in page_results)
    base_url = str(request.base_url).rstrip("/")

    return OCRResponse(
        job_id=job_id,
        filename=file.filename or "upload.pdf",
        total_pages=len(page_results),
        pages=page_results,
        full_text=full_text,
        language=language,
        download_url=f"{base_url}/ocr/download/{job_id}",
    )


@router.get("/download/{job_id}", summary="Download the searchable PDF")
async def download_pdf(job_id: str) -> Response:
    job = get_job(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found or has expired.")

    safe_name = job.filename.replace('"', "")
    return Response(
        content=job.pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="searchable_{safe_name}"',
            "Content-Length": str(len(job.pdf_bytes)),
        },
    )


@router.get("/languages", summary="List supported OCR languages")
async def list_languages() -> dict[str, str]:
    return SUPPORTED_LANGUAGES
