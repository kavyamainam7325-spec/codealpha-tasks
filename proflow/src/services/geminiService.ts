import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const generateTaskDescription = async (taskTitle: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a short, professional project management task description for a task titled: "${taskTitle}". Keep it under 100 words.`,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating description:", error);
    return "Failed to generate description.";
  }
};
