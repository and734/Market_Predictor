import { GoogleGenAI } from "@google/genai";
import { Source } from "../types";

const SYSTEM_INSTRUCTION = `Sei un analista finanziario esperto, obiettivo e conciso. Il tuo compito è generare un'analisi basata sui dati recenti trovati tramite la ricerca Google. Fornisci un'analisi concisa e bilanciata della risorsa richiesta e una breve previsione sul suo andamento a breve termine (riassunta in una singola frase). Utilizza solo informazioni recenti e verificabili. Il tuo output deve essere formattato in Markdown e includere due sezioni principali: 1. Analisi e Panoramica (Analysis and Overview) e 2. Previsione a Breve Termine (Short-Term Prediction).`;

export const analyzeMarket = async (ticker: string): Promise<{ content: string; sources: Source[] }> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key not found in environment variables");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash', // Using the stable alias for the 2.5 flash series
      contents: `Analizza l'andamento attuale e le prospettive future per: ${ticker}`,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }], // Enable Grounding
      },
    });

    const content = response.text || "Analisi non disponibile.";
    
    // Extract grounding sources
    const sources: Source[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web?.uri && chunk.web?.title) {
          sources.push({
            title: chunk.web.title,
            uri: chunk.web.uri
          });
        }
      });
    }

    return { content, sources };

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
