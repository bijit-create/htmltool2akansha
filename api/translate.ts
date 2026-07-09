import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ai } from "./_lib/gemini.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const { htmlContent, sourceLang, targetLang, grade, subject, customDictionary } = req.body;
    if (!htmlContent) {
      return res.status(400).json({ error: "Missing HTML content" });
    }

    let glossaryInstructions = "";
    if (customDictionary && typeof customDictionary === "object" && Object.keys(customDictionary).length > 0) {
      glossaryInstructions = `You MUST strictly use the following specific terminology mapping (Glossary/Translation Memory) for your translation:
${JSON.stringify(customDictionary, null, 2)}
Ensure every occurrence of these source terms is replaced exactly with their designated target terms.`;
    }

    const systemInstruction = `You are a professional educational translator specializing in translating Indian school activities aligned with the NCERT curriculum.
Your core task is to translate ALL visible educational text inside the HTML content from ${sourceLang} to ${targetLang}, for Grade: ${grade} and Subject: ${subject}.

CRITICAL RULE:
You are translating ONLY the visible educational text, strings in JavaScript objects, and text in image prompts. You MUST NOT modify HTML structure, tags, CSS class names, ids, styles, javascript function names, event listeners, file paths, variables, JSON structure keys, or formula structures.

Strict Translation Rules:
1. Translating visible HTML: Translate headings, paragraphs, questions, labels, buttons, feedback/success/error/hint messages, and captions.
2. JavaScript Data: Translate only string values in Javascript objects representing lesson data, questions, or configurations (e.g. lessonData.title, lessonData.engagingQuestion, feedback arrays). DO NOT translate keys, variable names, functions, or structural properties.
3. Keep NCERT academic alignment:
   - For secondary grades (9-12), use precise, standard academic textbooks terms. E.g. in Chemistry, "ऊष्मागतिकी" becomes "Thermodynamics" (in English) or vice-versa. Do not use casual language.
   - For primary grades (1-5), use highly familiar, child-friendly vocabulary. E.g., "सही उत्तर चुनिए" -> "Choose the correct answer".
4. Highlight Markers: If a term is enclosed in triple pipes like |||important term|||, translate only the text inside and KEEP the ||| markers exactly. For example: "|||ऊर्जा संरक्षण|||" -> "|||Conservation of Energy|||".
5. LaTeX/Math Equations: NEVER translate or touch formulas, LaTeX syntax (e.g., $$\\Delta U = Q - W$$, \\frac{}, \\sqrt{}, \\text{}, etc.). Leave them 100% unchanged.
6. Image Prompts: If an image prompt contains Hindi/source text in quotes, translate only that descriptive prompt text while maintaining keys and structure. For example, "prompt": "red box labeled 'निकाय'" -> "prompt": "red box labeled 'System'".
7. UI/Nav text: Ensure buttons (e.g. "अगला" -> "Next", "पीछे" -> "Back") and completions (e.g., "बधाई हो!" -> "Congratulations!") are fully translated.
8. Output: You must return the COMPLETE, valid translated HTML file with the same tags, script logic, CSS, and structural integrity. Do NOT add markdown code blocks (like \`\`\`html) in your output; return only the raw translated HTML content.

${glossaryInstructions}`;

    const prompt = `Translate the following HTML content from ${sourceLang} to ${targetLang} following all system rules.
Grade Level: ${grade}
Subject: ${subject}

HTML Content to Translate:
${htmlContent}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.1,
      }
    });

    let translatedHtml = response.text || "";

    if (translatedHtml.startsWith("```html")) {
      translatedHtml = translatedHtml.replace(/^```html\s*/i, "").replace(/\s*```$/i, "");
    } else if (translatedHtml.startsWith("```")) {
      translatedHtml = translatedHtml.replace(/^```\s*/, "").replace(/\s*```$/, "");
    }

    res.json({ translatedHtml });
  } catch (error: any) {
    console.error("Translation error:", error);
    res.status(500).json({ error: error.message || "Failed to translate content" });
  }
}
