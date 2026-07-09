import React, { useState } from "react";
import { 
  Sparkles, 
  HelpCircle, 
  Languages, 
  BookOpen, 
  ArrowRight, 
  RefreshCw, 
  GraduationCap, 
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import FileUploader from "./components/FileUploader";
import TerminologyDictionary, { TermMapping } from "./components/TerminologyDictionary";
import LivePreviewCompare from "./components/LivePreviewCompare";
import AudioGenerator from "./components/AudioGenerator";

const GRADES = [
  "Class 1-5 (Primary)",
  "Class 6-8 (Middle School)",
  "Class 9-10 (Secondary)",
  "Class 11-12 (Senior Secondary)"
];

const SUBJECTS = [
  "Chemistry",
  "Physics",
  "Biology",
  "Science",
  "Mathematics",
  "Social Science",
  "Environmental Studies (EVS)"
];

const LANGUAGES = [
  "Hindi",
  "English",
  "Bengali",
  "Tamil",
  "Telugu",
  "Marathi",
  "Gujarati",
  "Kannada",
  "Odia",
  "Malayalam",
  "Punjabi",
  "Assamese",
  "Urdu"
];

export default function App() {
  const [grade, setGrade] = useState("Class 11-12 (Senior Secondary)");
  const [subject, setSubject] = useState("Chemistry");
  const [sourceLang, setSourceLang] = useState("Hindi");
  const [targetLang, setTargetLang] = useState("English");
  
  // HTML Content State
  const [htmlContent, setHtmlContent] = useState("");
  const [fileName, setFileName] = useState("");
  
  // Language detection result
  const [detectedLang, setDetectedLang] = useState<string | null>(null);
  const [detectConfidence, setDetectConfidence] = useState<number | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [langConfirmed, setLangConfirmed] = useState(false);

  // Terminology Translation memory
  const [terms, setTerms] = useState<TermMapping[]>([]);
  const [isExtractingTerms, setIsExtractingTerms] = useState(false);

  // Translation result
  const [translatedHtml, setTranslatedHtml] = useState("");
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const handleDetectLanguage = async (content: string) => {
    if (!content) return;
    setIsDetecting(true);
    setLangConfirmed(false);
    try {
      const res = await fetch("/api/detect-language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ htmlContent: content })
      });
      const data = await res.json();
      if (data.language) {
        setDetectedLang(data.language);
        setDetectConfidence(data.confidence || 95);
        // Set the state if detected language is in our list
        const match = LANGUAGES.find(l => l.toLowerCase() === data.language.toLowerCase());
        if (match) {
          setSourceLang(match);
        }
      }
    } catch (err) {
      console.error("Language detection failed", err);
    } finally {
      setIsDetecting(false);
    }

    // Auto-generate NCERT Terminology suggestions
    handleExtractTerminology(content);
  };

  const handleExtractTerminology = async (content: string) => {
    if (!content) return;
    setIsExtractingTerms(true);
    try {
      const res = await fetch("/api/generate-vocabulary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          htmlContent: content,
          sourceLang,
          targetLang,
          grade,
          subject
        })
      });
      const data = await res.json();
      if (data.terms && Array.isArray(data.terms)) {
        setTerms(data.terms);
      }
    } catch (err) {
      console.error("Vocabulary extraction failed", err);
    } finally {
      setIsExtractingTerms(false);
    }
  };

  const handleTranslateHtml = async () => {
    if (!htmlContent) return;
    setIsTranslating(true);
    setTranslationError(null);
    
    // Build a dictionary map
    const customDictionary: Record<string, string> = {};
    terms.forEach(t => {
      if (t.sourceTerm && t.targetTerm) {
        customDictionary[t.sourceTerm.trim()] = t.targetTerm.trim();
      }
    });

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          htmlContent,
          sourceLang,
          targetLang,
          grade,
          subject,
          customDictionary
        })
      });
      const data = await res.json();
      if (data.translatedHtml) {
        setTranslatedHtml(data.translatedHtml);
        // Scroll smoothly to output preview
        setTimeout(() => {
          document.getElementById("preview-compare-container")?.scrollIntoView({ behavior: "smooth" });
        }, 150);
      } else if (data.error) {
        setTranslationError(data.error);
      }
    } catch (err: any) {
      console.error("Translation request failed", err);
      setTranslationError(err.message || "Something went wrong during translation.");
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Premium Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-black shadow-md shadow-indigo-100">
              <Languages className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                AnuVAAD
                <span className="text-xs bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-full border border-indigo-100">
                  NCERT Aligned
                </span>
              </h1>
              <p className="text-xs text-slate-500">AI-Powered HTML Educational Content Translator</p>
            </div>
          </div>
          <div className="text-xs text-slate-400 font-medium">
            Classroom Technology Suite
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Intro Card */}
        <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white p-8 rounded-2xl shadow-lg border border-indigo-800/20 relative overflow-hidden">
          <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 bg-[radial-gradient(circle_at_bottom_right,_var(--tw-gradient-stops))] from-indigo-400 via-transparent to-transparent pointer-events-none"></div>
          <div className="max-w-3xl space-y-3 relative z-10">
            <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 font-semibold text-xs rounded-full border border-indigo-500/30">
              AI Classroom Companion
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Translate HTML Activities with Zero Code Alterations
            </h2>
            <p className="text-indigo-200 text-sm leading-relaxed">
              Ensure pedagogical precision. Translate only visible curriculum text, questions, options, interactive keys, and image labels. 100% of mathematical formulas, LaTeX codes, Javascript state-variables, styles, and classes remain unaltered.
            </p>
          </div>
        </div>

        {/* Translation Configuration Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Metadata & Source Setup */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5" id="config-panel">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                Curriculum Metadata
              </h2>

              {/* Grade Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600">Grade / Standard Level</label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400">Controls terminology depth & tone simplicity.</p>
              </div>

              {/* Subject Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600">Subject Field</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400">Guides scientific, mathematical, or literary lexicon.</p>
              </div>

              {/* Language Direction */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Language Direction</h3>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Source Language</label>
                    <select
                      value={sourceLang}
                      onChange={(e) => setSourceLang(e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-md text-xs bg-white font-semibold"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Target Language</label>
                    <select
                      value={targetLang}
                      onChange={(e) => setTargetLang(e.target.value)}
                      className="w-full px-2 py-1.5 border border-slate-200 rounded-md text-xs bg-white font-semibold"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Language Detection Status Alert */}
            {htmlContent && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Detection Verdict</h3>
                {isDetecting ? (
                  <div className="flex items-center gap-2 py-1">
                    <RefreshCw className="h-4 w-4 text-indigo-600 animate-spin" />
                    <span className="text-xs font-semibold text-slate-600">Analyzing source text language...</span>
                  </div>
                ) : detectedLang ? (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center bg-indigo-50 border border-indigo-100 p-3 rounded-lg">
                      <div>
                        <div className="text-[10px] text-indigo-600 font-bold uppercase tracking-wide">Detected Language</div>
                        <div className="text-sm font-extrabold text-slate-800">{detectedLang}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-indigo-600 font-bold uppercase tracking-wide">Confidence</div>
                        <div className="text-sm font-extrabold text-slate-800">{detectConfidence}%</div>
                      </div>
                    </div>
                    
                    {!langConfirmed ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setLangConfirmed(true);
                            // Ensure the dropdown values match correctly
                            const match = LANGUAGES.find(l => l.toLowerCase() === detectedLang.toLowerCase());
                            if (match) setSourceLang(match);
                          }}
                          className="flex-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-bold transition-all"
                        >
                          Confirm Source Language
                        </button>
                        <button
                          type="button"
                          onClick={() => setLangConfirmed(true)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-semibold"
                        >
                          Overrule
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold bg-emerald-50 border border-emerald-100 px-3 py-2 rounded-md">
                        <CheckCircle className="h-4 w-4 shrink-0" />
                        Source verified as {sourceLang}.
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Waiting for HTML content to perform language audit.</p>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Main Uploader Workspace */}
          <div className="lg:col-span-8 space-y-6">
            <FileUploader
              htmlContent={htmlContent}
              setHtmlContent={setHtmlContent}
              fileName={fileName}
              setFileName={setFileName}
              onDetectLanguage={handleDetectLanguage}
            />

            {/* Translate Callout Button */}
            {htmlContent && (
              <div className="flex flex-col sm:flex-row justify-between items-center bg-indigo-600 text-white p-5 rounded-xl shadow-md gap-4">
                <div>
                  <h4 className="font-bold text-sm">Perfect! Setup Completed.</h4>
                  <p className="text-xs text-indigo-100 mt-0.5">
                    We will compile translation strings and preserve layout tags. Review terminology memory below!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleTranslateHtml}
                  disabled={isTranslating}
                  className="px-6 py-2.5 bg-white hover:bg-indigo-50 text-indigo-700 disabled:opacity-50 font-bold rounded-lg text-sm transition-all flex items-center gap-2 shrink-0 shadow-sm"
                  id="btn-run-translation"
                >
                  {isTranslating ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Translating Activity...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Translate with NCERT Standards
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Translation dictionary configuration */}
        {htmlContent && (
          <TerminologyDictionary
            terms={terms}
            setTerms={setTerms}
            isLoading={isExtractingTerms}
            onRefresh={() => handleExtractTerminology(htmlContent)}
            grade={grade}
            subject={subject}
          />
        )}

        {/* Translation Output Area */}
        {translationError && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3 text-rose-800">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Translation Process Failed</p>
              <p className="text-xs text-rose-700 mt-1">{translationError}</p>
            </div>
          </div>
        )}

        {translatedHtml && (
          <div className="space-y-8">
            <LivePreviewCompare
              originalHtml={htmlContent}
              translatedHtml={translatedHtml}
              fileName={fileName}
              targetLang={targetLang}
            />
            
            <AudioGenerator
              translatedHtml={translatedHtml}
              fileName={fileName}
              targetLang={targetLang}
              grade={grade}
              subject={subject}
            />
          </div>
        )}
      </main>
    </div>
  );
}
