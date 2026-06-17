"""
OCR processing logic.
Converts each page of an image-based PDF to a PIL image via pdf2image,
runs pytesseract, then builds a searchable PDF via reportlab.
"""

import io
import uuid
import logging
from pathlib import Path

import pytesseract
from pdf2image import convert_from_bytes
from PIL import Image
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.lib.utils import ImageReader

from app.schemas import PageResult
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def _configure_tesseract() -> None:
    """Apply tesseract binary path from settings.
    Always set it so pytesseract uses the configured value even on Windows
    where the binary is not on PATH.
    """
    if settings.tesseract_cmd:
        pytesseract.pytesseract.tesseract_cmd = settings.tesseract_cmd


def _page_to_result(page_image: Image.Image, page_number: int, language: str) -> PageResult:
    """Run OCR on a single PIL image and return a PageResult."""
    # Get detailed data including confidence scores
    data = pytesseract.image_to_data(
        page_image,
        lang=language,
        output_type=pytesseract.Output.DICT,
    )

    # Extract plain text
    text = pytesseract.image_to_string(page_image, lang=language)
    text = text.strip()

    # Calculate average confidence (ignore -1 sentinel values for non-word blocks)
    confidences = [c for c in data["conf"] if c != -1]
    avg_confidence = sum(confidences) / len(confidences) if confidences else 0.0

    word_count = len([w for w in text.split() if w])

    return PageResult(
        page_number=page_number,
        text=text,
        word_count=word_count,
        confidence=round(avg_confidence, 2),
    )


def _build_searchable_pdf(
    page_images: list[Image.Image],
    page_texts: list[str],
) -> bytes:
    """
    Build a searchable PDF where:
    - Each page renders the original scan as a full-page image (visual fidelity).
    - Invisible text overlay is drawn on top so the PDF is text-searchable.
    """
    buf = io.BytesIO()
    c = rl_canvas.Canvas(buf)

    for img, text in zip(page_images, page_texts):
        img_width, img_height = img.size
        # Map image pixels to points (72 pt/inch, OCR DPI 300)
        pt_w = img_width * 72.0 / settings.ocr_dpi
        pt_h = img_height * 72.0 / settings.ocr_dpi

        c.setPageSize((pt_w, pt_h))

        # Draw the original scan as background
        img_reader = ImageReader(img)
        c.drawImage(img_reader, 0, 0, width=pt_w, height=pt_h)

        # Invisible text overlay for searchability
        c.setFillColorRGB(0, 0, 0, alpha=0)  # fully transparent
        c.setFont("Helvetica", 8)

        # Simple approach: draw full extracted text as a single invisible block
        # positioned at the bottom-left; PDF viewers index the text regardless.
        text_object = c.beginText(0, pt_h - 10)
        text_object.setTextRenderMode(3)  # 3 = invisible
        for line in text.splitlines():
            text_object.textLine(line)
        c.drawText(text_object)

        c.showPage()

    c.save()
    return buf.getvalue()


def process_pdf(
    pdf_bytes: bytes,
    filename: str,
    language: str = "eng",
) -> tuple[list[PageResult], bytes]:
    """
    Full pipeline: PDF bytes → OCR results + searchable PDF bytes.

    Returns:
        (page_results, searchable_pdf_bytes)
    """
    _configure_tesseract()

    logger.info("Converting PDF pages to images (DPI=%d)", settings.ocr_dpi)
    page_images: list[Image.Image] = convert_from_bytes(
        pdf_bytes,
        dpi=settings.ocr_dpi,
        fmt="png",
        poppler_path=settings.poppler_path or None,
    )

    if not page_images:
        raise ValueError("No pages found in the uploaded PDF.")

    logger.info("Running OCR on %d page(s), language=%s", len(page_images), language)
    page_results: list[PageResult] = []
    page_texts: list[str] = []

    for i, img in enumerate(page_images, start=1):
        result = _page_to_result(img, page_number=i, language=language)
        page_results.append(result)
        page_texts.append(result.text)
        logger.debug("Page %d: %d words, confidence=%.1f%%", i, result.word_count, result.confidence)

    logger.info("Building searchable PDF")
    searchable_pdf = _build_searchable_pdf(page_images, page_texts)

    return page_results, searchable_pdf
