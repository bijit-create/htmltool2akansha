import React, { useState, useEffect } from "react";
import { 
  Volume2, 
  Play, 
  Pause, 
  Download, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  Archive, 
  Sparkles, 
  Sliders, 
  HelpCircle,
  FileAudio,
  Check,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import JSZip from "jszip";

interface AudioTrack {
  filePath: string;
  translatedText: string;
  cleanSpokenText: string;
  description: string;
  status: "pending" | "generating" | "success" | "failed";
  error?: string;
  audioBase64?: string;
}

interface AudioGeneratorProps {
  translatedHtml: string;
  fileName: string;
  targetLang: string;
  grade: string;
  subject: string;
}

export default function AudioGenerator({
  translatedHtml,
  fileName,
  targetLang,
  grade,
  subject,
}: AudioGeneratorProps) {
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isBatchGenerating, setIsBatchGenerating] = useState(false);
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);
  const [audioElements, setAudioElements] = useState<Record<string, HTMLAudioElement>>({});
  const [showReport, setShowReport] = useState(false);

  // Scan and extract tracks when the component loads or translatedHtml changes
  useEffect(() => {
    if (translatedHtml) {
      handleScanTracks();
    }
  }, [translatedHtml]);

  const handleScanTracks = async () => {
    setIsScanning(true);
    setShowReport(false);
    try {
      const res = await fetch("/api/extract-audio-tracks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          htmlContent: translatedHtml,
          targetLang,
          grade,
          subject,
        }),
      });
      const data = await res.json();
      if (data.audioTracks && Array.isArray(data.audioTracks)) {
        const loadedTracks = data.audioTracks.map((track: any) => ({
          ...track,
          status: "pending",
        }));
        setTracks(loadedTracks);
      }
    } catch (error) {
      console.error("Failed to extract narration tracks", error);
    } finally {
      setIsScanning(false);
    }
  };

  const updateTrackSpokenText = (index: number, newText: string) => {
    const updated = [...tracks];
    updated[index].cleanSpokenText = newText;
    updated[index].status = "pending"; // reset status so they can regenerate
    setTracks(updated);
  };

  const handleGenerateSingleAudio = async (index: number) => {
    const updatedTracks = [...tracks];
    updatedTracks[index].status = "generating";
    updatedTracks[index].error = undefined;
    setTracks(updatedTracks);

    try {
      const res = await fetch("/api/generate-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: tracks[index].cleanSpokenText,
          targetLang,
          grade,
        }),
      });
      const data = await res.json();
      
      if (data.audioBase64) {
        const updated = [...tracks];
        updated[index].audioBase64 = data.audioBase64;
        updated[index].status = "success";
        setTracks(updated);

        // Preload HTMLAudioElement
        const audioUrl = `data:audio/wav;base64,${data.audioBase64}`;
        const audio = new Audio(audioUrl);
        setAudioElements((prev) => ({ ...prev, [tracks[index].filePath]: audio }));
      } else {
        throw new Error(data.error || "Failed to compile TTS file.");
      }
    } catch (err: any) {
      const updated = [...tracks];
      updated[index].status = "failed";
      updated[index].error = err.message || "TTS error";
      setTracks(updated);
    }
  };

  const handleBatchGenerate = async () => {
    setIsBatchGenerating(true);
    setShowReport(false);
    
    for (let i = 0; i < tracks.length; i++) {
      // Generate only pending or failed tracks
      if (tracks[i].status !== "success") {
        await handleGenerateSingleAudio(i);
      }
    }
    
    setIsBatchGenerating(false);
    setShowReport(true);
  };

  const togglePlayback = (filePath: string) => {
    const audio = audioElements[filePath];
    if (!audio) return;

    if (currentlyPlaying === filePath) {
      audio.pause();
      setCurrentlyPlaying(null);
    } else {
      // Pause any other playing audio
      if (currentlyPlaying && audioElements[currentlyPlaying]) {
        audioElements[currentlyPlaying].pause();
      }
      audio.play();
      setCurrentlyPlaying(filePath);
      audio.onended = () => setCurrentlyPlaying(null);
    }
  };

  const handleDownloadZip = async () => {
    const zip = new JSZip();
    
    // Add translated HTML content as index.html
    zip.file("index.html", translatedHtml);
    
    // Add audio folder
    const audioFolder = zip.folder("audio");
    
    if (audioFolder) {
      tracks.forEach((track) => {
        if (track.audioBase64) {
          // Extract file name from track path
          const fileNameWithExt = track.filePath.split("/").pop() || "audio.wav";
          // Convert base64 back to raw binary bytes
          const binaryString = atob(track.audioBase64);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          audioFolder.file(fileNameWithExt, bytes);
        }
      });
    }

    // Generate zip blob and trigger client download
    const content = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(content);
    const a = document.createElement("a");
    const zipName = fileName.replace(/\.[^/.]+$/, "") + "_translated_activity.zip";
    a.href = url;
    a.download = zipName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const successCount = tracks.filter((t) => t.status === "success").length;
  const failedCount = tracks.filter((t) => t.status === "failed").length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6" id="audio-narration-workspace">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <Volume2 className="h-5 w-5 text-indigo-600 animate-pulse" />
          Classroom Voice Narration & Audio Generator
        </h2>
        <p className="text-sm text-slate-500">
          Transform curriculum text into high-fidelity Indian teacher-style classroom audio narration (.wav) perfectly sync'd with layout.
        </p>
      </div>

      {isScanning ? (
        <div className="flex flex-col items-center justify-center py-12 space-y-3">
          <RefreshCw className="h-8 w-8 text-indigo-600 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Scanning translated HTML elements for narration scripts...</p>
        </div>
      ) : tracks.length === 0 ? (
        <div className="text-center py-8 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
          <HelpCircle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600">No Narration Script Found</p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
            Click scanning below to auto-discover headings, instructions, responses, formulas, and options.
          </p>
          <button
            type="button"
            onClick={handleScanTracks}
            className="px-4 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-colors"
          >
            🔍 Scan Activity Narration
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* Action Header controls */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-indigo-50/40 p-4 rounded-xl border border-indigo-100/60">
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">Voice Mode Strategy</h4>
              <p className="text-xs text-slate-600">
                Using <span className="font-bold text-indigo-600">{grade.includes("Primary") ? "Friendly Child-centric ('Zephyr')" : "Academic Standard Teacher ('Kore')"}</span> based on Standard/Standardized guidelines.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleBatchGenerate}
                disabled={isBatchGenerating}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                {isBatchGenerating ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    Generating Batch ({tracks.filter(t => t.status === "success").length}/{tracks.length})...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-indigo-200" />
                    🎙️ Generate Audio for All Tracks
                  </>
                )}
              </button>
              
              {successCount > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Archive className="h-3.5 w-3.5" />
                  📦 Download Complete translated ZIP
                </button>
              )}
            </div>
          </div>

          {/* Conversion report feedback */}
          {showReport && (
            <div className="bg-slate-900 text-slate-100 rounded-xl p-5 font-mono text-xs space-y-3 shadow-md border border-slate-800">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-indigo-400 font-bold uppercase tracking-wider">Conversion Completed</span>
                <span className="text-slate-500">{new Date().toLocaleTimeString()}</span>
              </div>
              <div className="space-y-1">
                <p className="text-emerald-400 flex items-center gap-1.5">
                  <Check className="h-4 w-4 shrink-0" /> HTML: 1 converted and aligned
                </p>
                <div className="pt-2 pl-4 border-l border-slate-800 space-y-1">
                  <p className="text-slate-300 font-semibold mb-1">Audio Narration Files Status:</p>
                  {tracks.map((t, idx) => (
                    <div key={idx} className="flex justify-between items-center py-0.5">
                      <span className="text-slate-400 flex items-center gap-1">
                        {t.status === "success" ? (
                          <span className="text-emerald-500">✓</span>
                        ) : (
                          <span className="text-rose-500">✗</span>
                        )}
                        {t.filePath.split("/").pop()}
                      </span>
                      {t.status === "failed" && (
                        <span className="text-rose-400 text-[10px] italic">Failed: {t.error || "Missing script text"}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tracks List */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Narration Script Map</h3>
            
            <div className="grid gap-4">
              {tracks.map((track, index) => (
                <div 
                  key={index} 
                  className={`border rounded-xl p-4 transition-all duration-200 ${
                    track.status === "success" 
                      ? "border-emerald-100 bg-emerald-50/10" 
                      : track.status === "generating" 
                        ? "border-indigo-200 bg-indigo-50/10 animate-pulse" 
                        : track.status === "failed" 
                          ? "border-rose-200 bg-rose-50/10" 
                          : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        track.status === "success" 
                          ? "bg-emerald-50 text-emerald-600" 
                          : track.status === "failed" 
                            ? "bg-rose-50 text-rose-600" 
                            : "bg-slate-100 text-slate-600"
                      }`}>
                        <FileAudio className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">{track.filePath}</div>
                        <div className="text-[10px] text-slate-400 font-semibold">{track.description}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {track.status === "success" && (
                        <button
                          type="button"
                          onClick={() => togglePlayback(track.filePath)}
                          className="px-2.5 py-1 text-xs font-bold bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 flex items-center gap-1 transition-colors"
                        >
                          {currentlyPlaying === track.filePath ? (
                            <>
                              <Pause className="h-3 w-3" />
                              Pause Preview
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3 text-indigo-600" />
                              Listen WAV
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleGenerateSingleAudio(index)}
                        disabled={track.status === "generating" || isBatchGenerating}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shrink-0 ${
                          track.status === "success" 
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100" 
                            : track.status === "generating" 
                              ? "bg-indigo-50 text-indigo-600 cursor-not-allowed" 
                              : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
                        }`}
                      >
                        {track.status === "generating" ? (
                          <>
                            <RefreshCw className="h-3 w-3 animate-spin" />
                            Compiling...
                          </>
                        ) : track.status === "success" ? (
                          "Re-compile"
                        ) : (
                          "Generate Voice"
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Script Input text editors */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Readable Translation Reference</span>
                      <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-xs text-slate-600 max-h-20 overflow-y-auto font-medium">
                        {track.translatedText}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                        <Sliders className="h-3 w-3 text-indigo-500" />
                        Phonetic Script Editor (TTS input, clean formulas)
                      </span>
                      <textarea
                        value={track.cleanSpokenText}
                        onChange={(e) => updateTrackSpokenText(index, e.target.value)}
                        placeholder="Provide text for TTS to pronounce..."
                        rows={2}
                        className="w-full text-xs p-2.5 bg-white border border-slate-200 focus:border-indigo-500 rounded-lg focus:outline-none font-semibold text-slate-700"
                      />
                    </div>
                  </div>

                  {track.error && (
                    <div className="mt-2 text-[10px] text-rose-600 font-bold flex items-center gap-1 bg-rose-50 px-2 py-1 rounded-md">
                      <AlertCircle className="h-3 w-3" />
                      {track.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
