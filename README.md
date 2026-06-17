# PDFMagic

Convert image-based PDFs into fully searchable text-based PDFs using Tesseract OCR.

## Stack

| Layer    | Tech                                    |
| -------- | --------------------------------------- |
| Frontend | Next.js 14, TypeScript, Tailwind CSS    |
| Backend  | FastAPI, Pydantic v2, pytesseract       |
| OCR      | Tesseract (via pytesseract + pdf2image) |
| PDF out  | ReportLab                               |

---

## Prerequisites

1. **Python 3.10+**
2. **Node.js 18+**
3. **Tesseract OCR** — must be installed separately:
   - Windows: download the installer from https://github.com/UB-Mannheim/tesseract/wiki
     and add the install directory to your `PATH`, **or** set `TESSERACT_CMD` in `backend/.env`.
   - macOS: `brew install tesseract`
   - Ubuntu/Debian: `sudo apt install tesseract-ocr`
4. **Poppler** (required by pdf2image):
   - Windows: download from https://github.com/oschwartz10612/poppler-windows/releases
     and add the `bin/` folder to your `PATH`.
   - macOS: `brew install poppler`
   - Ubuntu/Debian: `sudo apt install poppler-utils`

---

## Getting started

### Backend

```bash
cd backend
pip install -r requirements.txt

# (Windows) copy and edit the env file
copy .env.example .env

# Start the API server
uvicorn app.main:app --reload --port 8000
```

API docs at http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

UI at http://localhost:3000

---

## REST API contract

### `POST /ocr/process`

Upload a PDF and run OCR.

**Request** — `multipart/form-data`

| Field      | Type   | Required | Description                        |
| ---------- | ------ | -------- | ---------------------------------- |
| `file`     | file   | ✓        | Image-based PDF (max 50 MB)        |
| `language` | string |          | Tesseract language code (default: `eng`) |

**Response** — `200 OK`

```jsonc
{
  "job_id": "uuid",
  "filename": "scan.pdf",
  "total_pages": 3,
  "pages": [
    {
      "page_number": 1,
      "text": "...",
      "word_count": 142,
      "confidence": 87.4
    }
  ],
  "full_text": "...",
  "language": "eng",
  "download_url": "http://localhost:8000/ocr/download/<job_id>"
}
```

### `GET /ocr/download/{job_id}`

Download the generated searchable PDF. Jobs expire after 1 hour.

### `GET /ocr/languages`

Returns a map of supported Tesseract language codes → display names.

### `GET /health`

```jsonc
{
  "status": "ok",
  "tesseract_available": true,
  "version": "1.0.0"
}
```

---

## Project structure

```
PDFMagic/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app, CORS, health endpoint
│   │   ├── config.py        # Pydantic settings
│   │   ├── schemas.py       # Pydantic response models
│   │   ├── ocr.py           # OCR pipeline (pdf2image → tesseract → reportlab)
│   │   ├── storage.py       # In-memory job store
│   │   └── routes/
│   │       └── ocr.py       # /ocr/* endpoints
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── app/
    │   ├── layout.tsx
    │   └── page.tsx         # Main upload / results page
    ├── components/
    │   ├── DropZone.tsx
    │   ├── LanguageSelect.tsx
    │   ├── ProgressBar.tsx
    │   ├── ResultPanel.tsx
    │   └── StatusBadge.tsx
    ├── lib/
    │   └── api.ts           # Typed API client
    └── .env.local
```
