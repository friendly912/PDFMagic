"use client";

import { useState } from "react";
import { OCRResponse } from "@/lib/api";

interface ResultPanelProps {
  result: OCRResponse;
  onReset: () => void;
}

export default function ResultPanel({ result, onReset }: ResultPanelProps) {
  const [activeTab, setActiveTab] = useState<"fulltext" | "pages">("fulltext");
  const [copied, setCopied] = useState(false);

  const avgConfidence =
    result.pages.reduce((sum, p) => sum + p.confidence, 0) / result.pages.length;

  async function copyText() {
    await navigator.clipboard.writeText(result.full_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Summary bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Pages", value: result.total_pages },
          {
            label: "Words",
            value: result.pages.reduce((s, p) => s + p.word_count, 0).toLocaleString(),
          },
          { label: "Avg. Confidence", value: `${avgConfidence.toFixed(1)}%` },
          { label: "Language", value: result.language.toUpperCase() },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
            <p className="mt-0.5 text-xl font-semibold text-slate-800">{value}</p>
          </div>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3">
        <a
          href={result.download_url}
          download={`searchable_${result.filename}`}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm
            font-semibold text-white shadow-sm hover:bg-indigo-700 active:bg-indigo-800
            focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download Searchable PDF
        </a>

        <button
          onClick={copyText}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white
            px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50
            focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 transition-colors"
          aria-label="Copy extracted text to clipboard"
        >
          {copied ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy Text
            </>
          )}
        </button>

        <button
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white
            px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50
            focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 transition-colors"
        >
          Process Another PDF
        </button>
      </div>

      {/* Tabs */}
      <div>
        <div className="flex border-b border-slate-200" role="tablist">
          {(["fulltext", "pages"] as const).map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium transition-colors focus:outline-none
                ${activeTab === tab
                  ? "border-b-2 border-indigo-600 text-indigo-600"
                  : "text-slate-500 hover:text-slate-700"
                }`}
            >
              {tab === "fulltext" ? "Full Text" : `Pages (${result.total_pages})`}
            </button>
          ))}
        </div>

        {/* Full text tab */}
        {activeTab === "fulltext" && (
          <div
            role="tabpanel"
            className="mt-3 max-h-96 overflow-y-auto rounded-xl border border-slate-200
              bg-slate-50 p-4 font-mono text-sm text-slate-700 whitespace-pre-wrap leading-relaxed"
          >
            {result.full_text || <span className="text-slate-400 italic">No text extracted.</span>}
          </div>
        )}

        {/* Per-page tab */}
        {activeTab === "pages" && (
          <div role="tabpanel" className="mt-3 flex flex-col gap-3 max-h-96 overflow-y-auto pr-1">
            {result.pages.map((page) => (
              <details
                key={page.page_number}
                className="rounded-xl border border-slate-200 bg-white open:shadow-sm"
              >
                <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-xl">
                  <span>Page {page.page_number}</span>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span>{page.word_count} words</span>
                    <span
                      className={`font-semibold ${
                        page.confidence >= 80
                          ? "text-green-600"
                          : page.confidence >= 50
                          ? "text-yellow-600"
                          : "text-red-500"
                      }`}
                    >
                      {page.confidence.toFixed(1)}% confidence
                    </span>
                  </div>
                </summary>
                <div className="border-t border-slate-100 px-4 py-3 font-mono text-sm text-slate-600 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                  {page.text || <span className="italic text-slate-400">No text on this page.</span>}
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
