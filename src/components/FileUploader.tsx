import React, { useState, useRef } from "react";
import { Upload, FileCode, CheckCircle2, Clipboard } from "lucide-react";
import { SAMPLE_HTML_HINDI } from "../sampleHtml";

interface FileUploaderProps {
  htmlContent: string;
  setHtmlContent: (content: string) => void;
  fileName: string;
  setFileName: (name: string) => void;
  onDetectLanguage: (content: string) => void;
}

export default function FileUploader({
  htmlContent,
  setHtmlContent,
  fileName,
  setFileName,
  onDetectLanguage,
}: FileUploaderProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isPasting, setIsPasting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (file && (file.type === "text/html" || file.name.endsWith(".html") || file.name.endsWith(".txt"))) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setHtmlContent(text);
        onDetectLanguage(text);
      };
      reader.readAsText(file);
    } else {
      alert("Please upload a valid HTML or text file.");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const loadSample = () => {
    setFileName("class11_chemistry_thermodynamics.html");
    setHtmlContent(SAMPLE_HTML_HINDI);
    onDetectLanguage(SAMPLE_HTML_HINDI);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6" id="uploader-container">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <FileCode className="h-5 w-5 text-indigo-600" />
            Upload Educational Activity
          </h2>
          <p className="text-sm text-slate-500">Provide the HTML file or code you want to translate</p>
        </div>
        <button
          type="button"
          onClick={loadSample}
          className="px-4 py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-100 transition-colors"
          id="btn-load-sample"
        >
          ⚡ Load Sample (Hindi NCERT Chemistry)
        </button>
      </div>

      <div className="flex gap-2 mb-4 border-b border-slate-100 pb-2">
        <button
          type="button"
          onClick={() => setIsPasting(false)}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${
            !isPasting
              ? "border-indigo-600 text-indigo-600 font-semibold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Drag & Drop File
        </button>
        <button
          type="button"
          onClick={() => setIsPasting(true)}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-all ${
            isPasting
              ? "border-indigo-600 text-indigo-600 font-semibold"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Paste Raw HTML Code
        </button>
      </div>

      {!isPasting ? (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center min-h-[220px] ${
            isDragActive
              ? "border-indigo-600 bg-indigo-50/50 scale-[0.99]"
              : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50"
          }`}
          id="drag-drop-zone"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".html,.txt"
            onChange={handleFileChange}
            className="hidden"
          />
          {htmlContent ? (
            <div className="flex flex-col items-center">
              <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700 max-w-xs truncate">{fileName}</p>
              <p className="text-xs text-slate-500 mt-1">
                {(htmlContent.length / 1024).toFixed(1)} KB loaded • Click or drag to replace
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="h-12 w-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700">Drag & drop your HTML file here</p>
              <p className="text-xs text-slate-400 mt-1">or click to browse from your device (.html or .txt)</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <textarea
              value={htmlContent}
              onChange={(e) => {
                setHtmlContent(e.target.value);
                setFileName("pasted_activity.html");
              }}
              placeholder="Paste your <html> code here..."
              rows={8}
              className="w-full font-mono text-xs p-4 bg-slate-900 text-slate-100 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              id="raw-html-textarea"
            />
            {htmlContent && (
              <div className="absolute right-3 bottom-3 flex items-center gap-1.5 bg-slate-800 text-slate-300 px-2 py-1 rounded-md text-xs font-semibold">
                <Clipboard className="h-3.5 w-3.5" />
                {(htmlContent.length / 1024).toFixed(1)} KB
              </div>
            )}
          </div>
          {htmlContent && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onDetectLanguage(htmlContent)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors"
              >
                🔍 Analyze Language & Content
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
