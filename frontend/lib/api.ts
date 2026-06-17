const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface PageResult {
  page_number: number;
  text: string;
  word_count: number;
  confidence: number;
}

export interface OCRResponse {
  job_id: string;
  filename: string;
  total_pages: number;
  pages: PageResult[];
  full_text: string;
  language: string;
  download_url: string;
}

export interface HealthResponse {
  status: "ok" | "degraded";
  tesseract_available: boolean;
  version: string;
}

export type SupportedLanguages = Record<string, string>;

// ── API helpers ───────────────────────────────────────────────────────────────

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      message = body.detail ?? body.error ?? message;
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

/**
 * Upload a PDF file for OCR processing.
 * @param file   The PDF File object
 * @param language Tesseract language code (e.g. "eng")
 * @param onProgress Optional progress callback (0-100)
 */
export async function processOCR(
  file: File,
  language: string,
  onProgress?: (pct: number) => void
): Promise<OCRResponse> {
  const form = new FormData();
  form.append("file", file);
  form.append("language", language);

  // XMLHttpRequest gives us upload progress; fetch does not.
  return new Promise<OCRResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    if (onProgress) {
      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });
    }

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as OCRResponse);
        } catch {
          reject(new Error("Invalid JSON response from server."));
        }
      } else {
        let message = `HTTP ${xhr.status}`;
        try {
          const body = JSON.parse(xhr.responseText);
          message = body.detail ?? body.error ?? message;
        } catch {
          // ignore
        }
        reject(new Error(message));
      }
    });

    xhr.addEventListener("error", () => reject(new Error("Network error — is the backend running?")));
    xhr.addEventListener("abort", () => reject(new Error("Request cancelled.")));

    xhr.open("POST", `${BASE_URL}/ocr/process`);
    xhr.send(form);
  });
}

/** Fetch the list of supported OCR languages. */
export async function fetchLanguages(): Promise<SupportedLanguages> {
  const res = await fetch(`${BASE_URL}/ocr/languages`);
  return handleResponse<SupportedLanguages>(res);
}

/** Fetch backend health status. */
export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch(`${BASE_URL}/health`);
  return handleResponse<HealthResponse>(res);
}

/** Return the direct download URL for a processed job. */
export function getDownloadUrl(jobId: string): string {
  return `${BASE_URL}/ocr/download/${jobId}`;
}
