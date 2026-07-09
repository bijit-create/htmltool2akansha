import React, { useState } from "react";
import { BookOpen, Plus, Trash2, Edit3, HelpCircle, Sparkles } from "lucide-react";

export interface TermMapping {
  sourceTerm: string;
  targetTerm: string;
  explanation: string;
}

interface TerminologyDictionaryProps {
  terms: TermMapping[];
  setTerms: (terms: TermMapping[]) => void;
  isLoading: boolean;
  onRefresh: () => void;
  grade: string;
  subject: string;
}

export default function TerminologyDictionary({
  terms,
  setTerms,
  isLoading,
  onRefresh,
  grade,
  subject,
}: TerminologyDictionaryProps) {
  const [newSource, setNewSource] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [newExp, setNewExp] = useState("");

  const handleTermChange = (index: number, val: string) => {
    const updated = [...terms];
    updated[index].targetTerm = val;
    setTerms(updated);
  };

  const handleAddTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSource.trim() || !newTarget.trim()) return;

    const newTerm: TermMapping = {
      sourceTerm: newSource.trim(),
      targetTerm: newTarget.trim(),
      explanation: newExp.trim() || "User added custom term mapping",
    };

    setTerms([...terms, newTerm]);
    setNewSource("");
    setNewTarget("");
    setNewExp("");
  };

  const handleDeleteTerm = (index: number) => {
    const updated = terms.filter((_, i) => i !== index);
    setTerms(updated);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6" id="dictionary-container">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            NCERT Terminology & Translation Memory
          </h2>
          <p className="text-sm text-slate-500">
            Customize key academic terms. These mappings will be strictly enforced during HTML translation.
          </p>
        </div>
        {terms.length > 0 && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg border border-slate-200 transition-colors flex items-center gap-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-600 animate-pulse" />
            Regenerate NCERT Suggesions
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 space-y-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          <p className="text-xs font-medium text-slate-500">Analyzing content & aligning with NCERT textbooks...</p>
        </div>
      ) : terms.length === 0 ? (
        <div className="text-center py-10 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
          <HelpCircle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-600">No Terminology Map Loaded</p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
            Input or upload an activity, select Grade & Subject, and we'll automatically extract key terms aligned with the NCERT standard.
          </p>
          <button
            type="button"
            onClick={onRefresh}
            className="px-4 py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-colors"
          >
            Extract Academic Terms
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 w-1/3">Source Term</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 w-1/3">Target NCERT Term (Editable)</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Curriculum Context / Rule</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600 w-16">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {terms.map((term, index) => (
                  <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-900 font-mono text-xs">
                      {term.sourceTerm}
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={term.targetTerm}
                          onChange={(e) => handleTermChange(index, e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-200 hover:border-slate-300 focus:border-indigo-500 rounded-md text-sm font-semibold text-slate-800 bg-white"
                          placeholder="Provide target word..."
                        />
                        <Edit3 className="absolute right-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {term.explanation}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteTerm(index)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition-colors"
                        title="Delete terminology pair"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">Add Custom Glossary Rule</h3>
            <form onSubmit={handleAddTerm} className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <input
                  type="text"
                  required
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  placeholder="Source Term (e.g. निकाय)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <input
                  type="text"
                  required
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  placeholder="Target NCERT Term (e.g. System)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newExp}
                  onChange={(e) => setNewExp(e.target.value)}
                  placeholder="Context / Standard (Optional)"
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
