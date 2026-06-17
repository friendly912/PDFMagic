"use client";

import { useCallback, useEffect, useState } from "react";
import DropZone from "@/components/DropZone";
import LanguageSelect from "@/components/LanguageSelect";
import ProgressBar from "@/components/ProgressBar";
import ResultPanel from "@/components/ResultPanel";
import StatusBadge from "@/components/StatusBadge";
import {
  fetchHealth,
  fetchLanguages,
  processOCR,
  type HealthResponse,
  type OCRResponse,
  type SupportedLanguages,
} from "@/lib/api";

type Stage = "idle" | "uploading" | "processing" | "done" | "error";

export default function HomePage() {
  // Backend health
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  // Languages
  const [languages, setLanguages] = useState<SupportedLanguages>({ eng: "English" });
  const [language, setLanguage] = useState("eng");

  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OCRResponse | null>(null);

  // Bootstrap
  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null))
      .finally(() => setHealthLoading(false));

    fetchLanguages()
      .then((langs) => {
        setLanguages(langs);
      })
      .catch(() => {
        // keep default
      });
  }, []);

  const handleFile = useCallback((f: File) => {
    setFile(f);
    setError(null);
    setResult(null);
    setStage("idle");
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    setError(null);
    setUploadProgress(0);
    setStage("uploading");

    try {
      const ocrResult = await processOCR(file, language, (pct) => {
        setUploadProgress(pct);
        if (pct === 100) setStage("processing");
      });
      setResult(ocrResult);
      setStage("done");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setStage("error");
    }
  }

  function handleReset() {
    setFile(null);
    setResult(null);
    setError(null);
    setStage("idle");
    setUploadProgress(0);
  }

  const isProcessing = stage === "uploading" || stage === "processing";

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 px-4 py-12">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <header className="mb-10 text-center">
          <div className="mb-3 flex items-center justify-center gap-2">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow"
              aria-hidden="true"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">PDFMagic</h1>
          </div>
          <p className="text-slate-500">
            Upload an image-based PDF, extract text with OCR, and download a fully searchable PDF.
          </p>
          <div className="mt-4 flex justify-center">
            <StatusBadge health={health} loading={healthLoading} />
          </div>
        </header>

        {/* Card */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="p-6 sm:p-8">
            {stage === "done" && result ? (
              <ResultPanel result={result} onReset={handleReset} />
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
                {/* Drop zone */}
                <DropZone onFile={handleFile} disabled={isProcessing} />

                {/* Selected file pill */}
                {file && (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 shrink-0 text-red-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                        />
                      </svg>
                      <span className="truncate text-sm text-slate-700">{file.name}</span>
                    </div>
                    <span className="ml-3 shrink-0 text-xs text-slate-400">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                )}

                {/* Language selector */}
                <LanguageSelect
                  languages={languages}
                  value={language}
                  onChange={setLanguage}
                  disabled={isProcessing}
                />

                {/* Progress */}
                {isProcessing && (
                  <div className="flex flex-col gap-2">
                    <ProgressBar
                      value={stage === "processing" ? 100 : uploadProgress}
                      label={stage === "processing" ? "Running OCR…" : "Uploading…"}
                    />
                    {stage === "processing" && (
                      <p className="text-center text-xs text-slate-400 animate-pulse">
                        This may take a moment depending on the number of pages…
                      </p>
                    )}
                  </div>
                )}

                {/* Error */}
                {stage === "error" && error && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="mt-0.5 h-4 w-4 shrink-0 text-red-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={!file || isProcessing}
                  className="w-full rounded-xl bg-indigo-600 px-6 py-3 text-base font-semibold text-white
                    shadow-sm transition-colors hover:bg-indigo-700 active:bg-indigo-800
                    focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2
                    disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isProcessing ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg
                        className="h-4 w-4 animate-spin"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      {stage === "uploading" ? "Uploading…" : "Processing…"}
                    </span>
                  ) : (
                    "Run OCR"
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center text-xs text-slate-400">
          Powered by Tesseract OCR · FastAPI · Next.js 14
        </footer>
      </div>
    </main>
  );
}
