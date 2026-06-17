"use client";

import { SupportedLanguages } from "@/lib/api";

interface LanguageSelectProps {
  languages: SupportedLanguages;
  value: string;
  onChange: (lang: string) => void;
  disabled?: boolean;
}

export default function LanguageSelect({
  languages,
  value,
  onChange,
  disabled = false,
}: LanguageSelectProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="language-select" className="text-sm font-medium text-slate-700">
        OCR Language
      </label>
      <select
        id="language-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800
          shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200
          disabled:cursor-not-allowed disabled:opacity-50"
      >
        {Object.entries(languages).map(([code, name]) => (
          <option key={code} value={code}>
            {name} ({code})
          </option>
        ))}
      </select>
    </div>
  );
}
