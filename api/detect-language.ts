import type { VercelRequest, VercelResponse } from "@vercel/node";
import { Type } from "@google/genai";
import { ai } from "./_lib/gemini.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const { htmlContent } = req.body;
    if (!htmlContent || typeof htmlContent !== "string") {
      return res.status(400).json({ error: "Missing HTML content" });
    }

    const snippet = htmlContent.slice(0, 15000);

    const prompt = `Analyze the following educational content and detect the primary human language used for instruction (e.g., Hindi, Bengali, Spanish, English). Return the response in a structured JSON format containing the language name and your confidence score as a percentage between 0 and 100. Do not include any markdown format tags or other characters outside the JSON object.

Educational content snippet:
"""
${snippet}
"""`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            language: {
              type: Type.STRING,
              description: "Name of the detected language, e.g. Hindi, Bengali, Spanish, etc."
            },
            confidence: {
              type: Type.NUMBER,
              description: "Confidence percentage (number between 0 and 100)"
            }
          },
          required: ["language", "confidence"]
        }
      }
    });

    const responseText = response.text?.trim() || "{}";
    const result = JSON.parse(responseText);
    res.json(result);
  } catch (error: any) {
    console.error("Language detection error:", error);
    res.status(500).json({ error: error.message || "Failed to detect language" });
  }
}
