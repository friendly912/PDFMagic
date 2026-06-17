"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";

interface DropZoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

export default function DropZone({ onFile, disabled = false }: DropZoneProps) {
  const [dragActive, setDragActive] = useState(false);

  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted[0]) onFile(accepted[0]);
    },
    [onFile]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024, // 50 MB
    disabled,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
    onDropAccepted: () => setDragActive(false),
    onDropRejected: () => setDragActive(false),
  });

  const rejection = fileRejections[0];

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={`
          relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed
          px-8 py-14 text-center transition-colors cursor-pointer select-none
          ${disabled ? "opacity-50 cursor-not-allowed border-slate-300 bg-slate-50" : ""}
          ${isDragActive || dragActive
            ? "border-indigo-500 bg-indigo-50"
            : "border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/40"
          }
        `}
        aria-label="PDF drop zone"
      >
        <input {...getInputProps()} aria-label="PDF file input" />

        {/* Icon */}
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-full transition-colors
            ${isDragActive ? "bg-indigo-100" : "bg-slate-100"}`}
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-8 w-8 ${isDragActive ? "text-indigo-600" : "text-slate-400"}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
            />
          </svg>
        </div>

        {/* Copy */}
        {isDragActive ? (
          <p className="text-base font-medium text-indigo-600">Drop your PDF here</p>
        ) : (
          <>
            <p className="text-base font-medium text-slate-700">
              Drag &amp; drop a PDF, or{" "}
              <span className="text-indigo-600 underline underline-offset-2">browse</span>
            </p>
            <p className="text-sm text-slate-400">Image-based PDFs only · max 50 MB</p>
          </>
        )}
      </div>

      {/* Rejection error */}
      {rejection && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {rejection.errors[0]?.message ?? "Invalid file."}
        </p>
      )}
    </div>
  );
}
