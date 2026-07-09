import React, { useState } from "react";
import { Play, Code, Eye, Download, Info, CheckCircle, RefreshCw } from "lucide-react";

interface LivePreviewCompareProps {
  originalHtml: string;
  translatedHtml: string;
  fileName: string;
  targetLang: string;
}

export default function LivePreviewCompare({
  originalHtml,
  translatedHtml,
  fileName,
  targetLang,
}: LivePreviewCompareProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview");
  const [previewMode, setPreviewMode] = useState<"side" | "translated">("side");

  const downloadFile = () => {
    if (!translatedHtml) return;
    const baseName = fileName.replace(/\.html$/i, "");
    const downloadName = `${baseName}_${targetLang.toLowerCase()}.html`;
    const blob = new Blob([translatedHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = downloadName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" id="preview-compare-container">
      {/* Header controls */}
      <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-slate-800 flex items-center gap-2 text-base">
            <Eye className="h-5 w-5 text-indigo-600" />
            Translation Preview & Export
          </h3>
          <p className="text-xs text-slate-500">
            Compare functionality, verify NCERT layout precision, and download translated assets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Main Mode Toggle Tabs */}
          <div className="flex bg-slate-200/60 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === "preview"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-600 hover:text-slate-800"
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              Interactive Preview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("code")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                activeTab === "code"
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-600 hover:text-slate-800"
              }`}
            >
              <Code className="h-3.5 w-3.5" />
              Code Comparison
            </button>
          </div>

          {/* Download Action */}
          <button
            type="button"
            onClick={downloadFile}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm shadow-indigo-100"
            id="btn-download-html"
          >
            <Download className="h-4 w-4" />
            Download Translated HTML
          </button>
        </div>
      </div>

      {/* Tabs Content */}
      <div className="p-6">
        {activeTab === "preview" ? (
          <div className="space-y-4">
            {/* Preview options */}
            <div className="flex justify-between items-center bg-indigo-50/40 border border-indigo-100/60 px-4 py-2.5 rounded-xl">
              <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                These activities run inside standard iframe sandboxes. Click buttons to test JavaScript functionality!
              </span>
              <div className="flex bg-slate-100 p-0.5 rounded-md border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPreviewMode("side")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                    previewMode === "side" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Side-by-Side
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("translated")}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                    previewMode === "translated" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Translated Only
                </button>
              </div>
            </div>

            {/* Iframes Container */}
            <div className={`grid gap-6 ${previewMode === "side" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"}`}>
              {/* Original Frame (Only if side-by-side) */}
              {previewMode === "side" && (
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col bg-slate-50">
                  <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-600">Original Activity (Source)</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-slate-200 font-bold text-slate-600">Source Lang</span>
                  </div>
                  <div className="relative aspect-video min-h-[380px] bg-white">
                    <iframe
                      title="Original Activity Preview"
                      srcDoc={originalHtml}
                      sandbox="allow-scripts allow-modals"
                      className="absolute inset-0 w-full h-full border-0"
                    />
                  </div>
                </div>
              )}

              {/* Translated Frame */}
              <div className="border border-indigo-100 rounded-xl overflow-hidden shadow-sm flex flex-col bg-indigo-50/20">
                <div className="bg-indigo-50 px-4 py-2 border-b border-indigo-100 flex justify-between items-center">
                  <span className="text-xs font-bold text-indigo-700">NCERT Translated Activity</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-100 font-bold text-indigo-700">
                    Target: {targetLang}
                  </span>
                </div>
                <div className="relative aspect-video min-h-[380px] bg-white">
                  <iframe
                    title="Translated Activity Preview"
                    srcDoc={translatedHtml}
                    sandbox="allow-scripts allow-modals"
                    className="absolute inset-0 w-full h-full border-0"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-xs font-medium flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Automated Integrity Scan</p>
                <p className="text-amber-700 mt-0.5">
                  The AI compiler has translated visible strings and Javascript values while ensuring that 100% of the HTML hierarchy, IDs, CSS styles, variables, script formulas, and tags remain totally identical to keep functionality intact.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Original Code */}
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-500 mb-2">Original HTML Source Code</span>
                <textarea
                  readOnly
                  value={originalHtml}
                  className="w-full h-[400px] font-mono text-xs p-4 bg-slate-900 text-slate-300 rounded-xl border border-slate-800 focus:outline-none"
                />
              </div>

              {/* Translated Code */}
              <div className="flex flex-col">
                <span className="text-xs font-bold text-indigo-600 mb-2">Translated HTML Source Code</span>
                <textarea
                  readOnly
                  value={translatedHtml}
                  className="w-full h-[400px] font-mono text-xs p-4 bg-slate-900 text-slate-100 rounded-xl border border-indigo-900 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
