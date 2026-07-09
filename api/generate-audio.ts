import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ai, pcmToWav } from "./_lib/gemini.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const { text, targetLang, grade } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Missing text for TTS" });
    }

    const accentInstruction = "with a clear, polite, natural Indian accent (Indian English pronunciation for English, or standard native Indian regional accent for Hindi, Bengali, Tamil, Marathi, etc.)";
    let voiceName = "Kore";
    let promptPref = `Read in an academic, precise, professional teacher voice ${accentInstruction}: `;

    const gradeLower = (grade || "").toLowerCase();
    if (gradeLower.includes("class 1-5") || gradeLower.includes("primary")) {
      voiceName = "Zephyr";
      promptPref = `Read in a cheerful, friendly, child-appropriate teacher voice ${accentInstruction}: `;
    } else if (gradeLower.includes("class 6-8") || gradeLower.includes("middle")) {
      voiceName = "Zephyr";
      promptPref = `Read in a clear, friendly, encouraging teacher-style tone ${accentInstruction}: `;
    } else {
      voiceName = "Kore";
      promptPref = `Read in an academic, precise, professional teacher voice ${accentInstruction}: `;
    }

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

    const pcmBuffer = Buffer.from(base64Pcm, "base64");
    const wavBuffer = pcmToWav(pcmBuffer, 24000);
    const base64Wav = wavBuffer.toString("base64");

    res.json({ audioBase64: base64Wav });
  } catch (error: any) {
    console.error("TTS audio generation error:", error);
    res.status(500).json({ error: error.message || "Failed to generate audio" });
  }
}
