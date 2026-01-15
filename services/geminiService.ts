
import { GoogleGenAI, Type } from "@google/genai";
import { AuraAnalysis } from "../types";

export const analyzeAura = async (imageUrl: string, title: string): Promise<AuraAnalysis> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the artistic 'aura' of this artwork titled '${title}'. Base your analysis on the title and visual vibes (conceptually). Provide a response in JSON format.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mood: { type: Type.STRING, description: "One word for the mood." },
            style: { type: Type.STRING, description: "Artistic style category." },
            energy: { type: Type.STRING, description: "Type of energy (e.g., High, Calm, Melancholic)." },
            poeticDescription: { type: Type.STRING, description: "A poetic description of the 'aura' of the work." }
          },
          required: ["mood", "style", "energy", "poeticDescription"]
        }
      }
    });

    return JSON.parse(response.text.trim());
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      mood: "Mysterious",
      style: "Digital Contemporary",
      energy: "Vibrant",
      poeticDescription: "The aura of this piece remains an enigma, vibrating with hidden textures and unspoken stories."
    };
  }
};
