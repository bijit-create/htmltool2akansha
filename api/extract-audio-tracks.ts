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

    const systemInstruction = `You are an expert NCERT Aligned classroom audio narrator.
Your task is to analyze the translated HTML content and identify all the audio narration tracks that are needed or referenced.

If the HTML contains explicit <audio> tags (e.g. <audio src="audio/step-1.wav">), you MUST extract them and map them with their exact file path as "filePath".
If no explicit <audio> tags are found in the HTML, you MUST generate standard logical narration tracks for the activity:
- "audio/title.wav" (For the lesson title)
- "audio/intro.wav" (For the introductory paragraphs or explanations)
- "audio/question.wav" (For questions, instructions, or buttons)
- "audio/correct.wav" (For positive/correct feedback message)
- "audio/wrong.wav" (For incorrect feedback message)

Track Generation and Narration Rules:
1. Heading inside Engaging Question: You MUST include the HTML main heading/title inside the engaging-question or introductory voice over, but do NOT say "Today we are learning about". Start directly with the heading text itself (e.g., "[HTML Heading]. [Engaging Question]").
2. Next Question Hint in Steps: In any step audio tracks or sequential elements, make sure to append/include the "next question hint" (or next step hint) at the end of the step's narration explanation so students are guided smoothly.
3. Summary & Key Points Introduction: For any summary or key takeaway section/bullet points, the voice over MUST explicitly state "Summary - Key Points" prior to reading the actual summary points. However, do NOT read or mention point numbers or bullet prefix characters (like "Point 1", "Number 1", or "1.") in the summary points; speak them smoothly as direct narrative statements.

For each track, generate a JSON object with:
- "filePath": Exact file path (e.g., "audio/step-1.wav" or "audio/title.wav")
- "translatedText": The clean, translated readable text associated with this narration.
- "cleanSpokenText": The phonetic version optimized for Text-to-Speech (TTS).
  * Strips out any HTML tags.
  * Strips out highlight triple pipes like "|||".
  * EXTREMELY IMPORTANT: Converts mathematical and chemical formulas into clear natural speech pronunciation. E.g., "$\\Delta U = Q - W$" becomes "Delta U equals Q minus W". "Q = 0" becomes "Q is equal to zero". "\\frac{1}{2}" becomes "one half".
- "description": Context about where this narration is used.`;

    const prompt = `Analyze this translated educational HTML content and extract all required audio narration files.
Grade Level: ${grade}
Subject: ${subject}
Target Language: ${targetLang}

HTML Content:
${htmlContent.slice(0, 40000)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            audioTracks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  filePath: { type: Type.STRING },
                  translatedText: { type: Type.STRING },
                  cleanSpokenText: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["filePath", "translatedText", "cleanSpokenText", "description"]
              }
            }
          },
          required: ["audioTracks"]
        }
      }
    });

    const responseText = response.text?.trim() || "{\"audioTracks\": []}";
    const result = JSON.parse(responseText);
    res.json(result);
  } catch (error: any) {
    console.error("Audio tracks extraction error:", error);
    res.status(500).json({ error: error.message || "Failed to extract audio tracks" });
  }
}
