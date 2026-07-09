import type { VercelRequest, VercelResponse } from "@vercel/node";
import { Type } from "@google/genai";
import { ai } from "./_lib/gemini.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const { htmlContent, sourceLang, targetLang, grade, subject } = req.body;
    if (!htmlContent) {
      return res.status(400).json({ error: "Missing HTML content" });
    }

    const snippet = htmlContent.slice(0, 25000);

    const systemInstruction = `You are an expert NCERT Aligned educational terminology extractor and translator.
Your role is to scan the provided HTML activity snippet and extract up to 15 key scientific, mathematical, or academic terms, phrases, or concept names in the source language (${sourceLang}).
Then, provide their correct, precise NCERT-aligned translation in the target language (${targetLang}) tailored specifically for Class/Grade: ${grade} and Subject: ${subject}.
Also provide a short 1-sentence educational context explaining why this translation is chosen or how it is used in the NCERT curriculum.`;

    const prompt = `Analyze this HTML educational activity content and identify key subject-specific vocabulary terms.
Grade level: ${grade}
Subject: ${subject}
Source Language: ${sourceLang}
Target Language: ${targetLang}

Content snippet:
"""
${snippet}
"""

Extract the key academic words and suggest NCERT aligned translations. Return a JSON object with a 'terms' array of objects containing 'sourceTerm', 'targetTerm', and 'explanation'.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            terms: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sourceTerm: { type: Type.STRING, description: "The term in the source language extracted from the text." },
                  targetTerm: { type: Type.STRING, description: "The translated term in the target language aligned with NCERT standard." },
                  explanation: { type: Type.STRING, description: "Brief justification or context under the NCERT curriculum." }
                },
                required: ["sourceTerm", "targetTerm", "explanation"]
              }
            }
          },
          required: ["terms"]
        }
      }
    });

    const responseText = response.text?.trim() || "{\"terms\": []}";
    const result = JSON.parse(responseText);
    res.json(result);
  } catch (error: any) {
    console.error("Vocabulary extraction error:", error);
    res.status(500).json({ error: error.message || "Failed to generate vocabulary" });
  }
}
