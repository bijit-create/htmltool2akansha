import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

// Initialize Gemini SDK with client header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limit for large HTML files
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API Route: Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // API Route: Language Detection
  app.post("/api/detect-language", async (req, res) => {
    try {
      const { htmlContent } = req.body;
      if (!htmlContent || typeof htmlContent !== "string") {
        return res.status(400).json({ error: "Missing HTML content" });
      }

      // We extract a small preview of the text to avoid wasting tokens on large structures
      // by finding clean text nodes using a simple regex or sending a slice of the document.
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
  });

  // API Route: Extract Vocabulary and suggest translations
  app.post("/api/generate-vocabulary", async (req, res) => {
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
  });

  // API Route: Translate HTML
  app.post("/api/translate", async (req, res) => {
    try {
      const { htmlContent, sourceLang, targetLang, grade, subject, customDictionary } = req.body;
      if (!htmlContent) {
        return res.status(400).json({ error: "Missing HTML content" });
      }

      // Construct glossary mapping if customDictionary is provided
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

      // We use gemini-3.5-flash for HTML translation to handle larger file lengths and keep it responsive and cost-effective.
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.1, // Low temperature for high fidelity and adherence to constraints
        }
      });

      let translatedHtml = response.text || "";

      // Clean up any accidental markdown wrappers in case the model ignored the system instructions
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
  });

  // Helper: Wrap raw PCM bytes in a WAV header
  function pcmToWav(pcmBuffer: Buffer, sampleRate: number = 24000): Buffer {
    const numChannels = 1; // mono
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    
    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + pcmBuffer.length, 4);
    header.write("WAVE", 8);
    header.write("fmt ", 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write("data", 36);
    header.writeUInt32LE(pcmBuffer.length, 40);

    return Buffer.concat([header, pcmBuffer]);
  }

  // API Route: Extract Audio Tracks/Narration from HTML content
  app.post("/api/extract-audio-tracks", async (req, res) => {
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
  });

  // API Route: Generate WAV Speech from Spoken Text
  app.post("/api/generate-audio", async (req, res) => {
    try {
      const { text, targetLang, grade } = req.body;
      if (!text || typeof text !== "string") {
        return res.status(400).json({ error: "Missing text for TTS" });
      }

      // Voice strategy based on Grade / Standard Level and Indian Accent requirement
      let accentInstruction = "with a clear, polite, natural Indian accent (Indian English pronunciation for English, or standard native Indian regional accent for Hindi, Bengali, Tamil, Marathi, etc.)";
      let voiceName = "Kore"; // Academic, clear
      let promptPref = `Read in an academic, precise, professional teacher voice ${accentInstruction}: `;

      if (grade.toLowerCase().includes("class 1-5") || grade.toLowerCase().includes("primary")) {
        voiceName = "Zephyr"; // Friendly, engaging
        promptPref = `Read in a cheerful, friendly, child-appropriate teacher voice ${accentInstruction}: `;
      } else if (grade.toLowerCase().includes("class 6-8") || grade.toLowerCase().includes("middle")) {
        voiceName = "Zephyr"; // Clear concept teacher
        promptPref = `Read in a clear, friendly, encouraging teacher-style tone ${accentInstruction}: `;
      } else {
        voiceName = "Kore"; // High school precise
        promptPref = `Read in an academic, precise, professional teacher voice ${accentInstruction}: `;
      }

      // Use native TTS model to generate raw PCM audio
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: `${promptPref}${text}` }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Pcm = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Pcm) {
        throw new Error("Gemini TTS response did not return any audio data.");
      }

      // Convert raw PCM to CD-quality standard WAV format
      const pcmBuffer = Buffer.from(base64Pcm, "base64");
      const wavBuffer = pcmToWav(pcmBuffer, 24000); // 24kHz is the output sample rate of the model
      const base64Wav = wavBuffer.toString("base64");

      res.json({ audioBase64: base64Wav });
    } catch (error: any) {
      console.error("TTS audio generation error:", error);
      res.status(500).json({ error: error.message || "Failed to generate audio" });
    }
  });

  // Vite middleware setup for Development vs Production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
