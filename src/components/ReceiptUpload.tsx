import React, { useRef, useState } from 'react';
import { Upload, FileText, X, Image as ImageIcon } from 'lucide-react';

interface ReceiptUploadProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
  previewUrl?: string;
  loading?: boolean;
}

export const ReceiptUpload: React.FC<ReceiptUploadProps> = ({
  onFileSelect,
  selectedFile,
  onClear,
  previewUrl,
  loading = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
      if (validTypes.includes(file.type)) {
        onFileSelect(file);
      } else {
        alert('Please upload an image (JPG, PNG) or a PDF file.');
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  const triggerInputClick = () => {
    fileInputRef.current?.click();
  };

  const isPdf = selectedFile?.type === 'application/pdf' || previewUrl?.includes('.pdf') || previewUrl?.startsWith('data:application/pdf');

  return (
    <div className="w-full flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
        Receipt Attachment (Optional)
      </span>
      
      {selectedFile || previewUrl ? (
        <div className="relative border border-customBorder rounded-xl p-4 bg-slate-50/50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {isPdf ? (
              <div className="p-2.5 rounded-lg bg-red-50 text-red-500 shrink-0">
                <FileText size={20} />
              </div>
            ) : (
              <div className="p-2.5 rounded-lg bg-blue-50 text-blue-500 shrink-0 relative overflow-hidden w-11 h-11 flex items-center justify-center">
                {selectedFile ? (
                  <ImageIcon size={20} className="text-blue-500" />
                ) : (
                  <img src={previewUrl} alt="Receipt preview" className="w-full h-full object-cover absolute inset-0" />
                )}
              </div>
            )}
            <div className="min-w-0 flex flex-col">
              <span className="text-sm font-medium text-slate-700 truncate">
                {selectedFile ? selectedFile.name : 'Receipt Attached'}
              </span>
              <span className="text-xs text-slate-400">
                {selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : 'Attached via Storage'}
              </span>
            </div>
          </div>
          
          <button
            type="button"
            onClick={onClear}
            className="p-1.5 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={triggerInputClick}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 flex flex-col items-center gap-2 ${
            isDragActive
              ? 'border-primary bg-blue-50/20'
              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*,application/pdf"
            onChange={handleChange}
            disabled={loading}
          />
          <div className="p-3 rounded-full bg-slate-100 text-slate-400">
            <Upload size={20} />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-slate-700">
              Drag & drop file here or <span className="text-primary hover:underline">browse</span>
            </span>
            <span className="text-xs text-slate-400">
              Supports JPG, PNG, GIF, or PDF (up to 5MB)
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
