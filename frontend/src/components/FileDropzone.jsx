import { Upload, FileText, AlertCircle, X } from 'lucide-react';
import { useState, useRef } from 'react';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * PDF-only drag-and-drop / click file selector.
 */
export const FileDropzone = ({ onFileSelected, selectedFile = null, onClear, disabled = false }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const inputRef = useRef(null);

  const validateFile = (file) => {
    const isPdfExt = /\.pdf$/i.test(file.name);
    const isPdfMime = !file.type || file.type === 'application/pdf';
    if (!isPdfExt || !isPdfMime) {
      return 'Please upload a valid PDF file (.pdf only).';
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return 'File size exceeds the 5 MB limit.';
    }
    if (file.size === 0) {
      return 'The selected PDF file is empty.';
    }
    return null;
  };

  const handleFile = (file) => {
    const error = validateFile(file);
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError(null);
    onFileSelected(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  if (selectedFile) {
    return (
      <div className="flex items-center justify-between p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <FileText size={20} className="text-emerald-700" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{selectedFile.name}</p>
            <p className="text-xs text-slate-500">
              {(selectedFile.size / 1024).toFixed(1)} KB • PDF Document
            </p>
          </div>
        </div>
        {onClear && !disabled && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Remove selected file"
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-white transition-colors"
          >
            <X size={16} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={!disabled ? () => inputRef.current?.click() : undefined}
        className={`relative border-2 border-dashed rounded-2xl p-5 sm:p-10 text-center transition-all duration-300 cursor-pointer select-none
          ${isDragging ? 'border-emerald-500 bg-emerald-50 scale-[1.01]' : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'}
          ${disabled ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleInputChange}
          className="hidden"
        />

        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-colors ${
            isDragging ? 'bg-emerald-100' : 'bg-white border border-slate-200 shadow-sm'
          }`}
        >
          <Upload size={24} className={isDragging ? 'text-emerald-600' : 'text-slate-500'} />
        </div>

        <h3 className="text-base font-semibold text-slate-800 mb-1">
          {isDragging ? 'Drop your PDF resume here' : 'Upload your CV (PDF)'}
        </h3>
        <p className="text-sm text-slate-500 mb-4">
          Drag &amp; drop or <span className="text-emerald-600 font-medium">browse files</span>
        </p>

        <div className="flex items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs text-slate-600 font-medium shadow-sm">
            <FileText size={12} className="text-red-500" /> PDF only • Max 5 MB
          </span>
        </div>
      </div>

      {validationError && (
        <div className="flex items-center gap-2 mt-3 px-4 py-2.5 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle size={15} className="text-red-500 flex-shrink-0" />
          <p className="text-sm text-red-700">{validationError}</p>
        </div>
      )}
    </div>
  );
};
