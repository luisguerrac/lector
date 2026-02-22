import { GoogleGenAI, Type, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function explainPage(pdfBase64: string, pageNumber: number) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: pdfBase64,
          },
        },
        {
          text: `Por favor, explica la página ${pageNumber} de este PDF de manera larga, tendida y detallada. Desglosa los conceptos para que sean fáciles de entender. Responde en español y usa un formato amigable.`,
        },
      ],
    },
  });
  return response.text;
}

export async function generateQuiz(pdfBase64: string, pageNumber: number) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: pdfBase64,
          },
        },
        {
          text: `Genera un quiz interactivo, gamificado y entretenido de opción múltiple basado ÚNICAMENTE en el contenido de la página ${pageNumber} de este PDF. El quiz debe servir como método de retroalimentación y estudio. Responde en español.`,
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING, description: "La pregunta del quiz" },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4 posibles respuestas",
            },
            correctAnswerIndex: {
              type: Type.INTEGER,
              description: "Índice de la respuesta correcta (0-3)",
            },
            explanation: {
              type: Type.STRING,
              description: "Explicación de por qué la respuesta es correcta",
            },
          },
          required: ["question", "options", "correctAnswerIndex", "explanation"],
        },
      },
    },
  });
  return JSON.parse(response.text || "[]");
}

export async function generateSpeech(text: string) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: "Kore" },
        },
      },
    },
  });
  const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  return inlineData;
}
