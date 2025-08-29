

import { DRKnowledgeBase } from './DRKnowledgeBase';

export class HybridAIService {
    private knowledgeBase: DRKnowledgeBase;

    constructor(knowledgeBase: DRKnowledgeBase) {
      this.knowledgeBase = knowledgeBase;
      console.log('HybridAIService instance created.');
    }
  
    async getAIResponse(message: string, provider: 'gemini' | 'static') {
      const systemPrompt = this.buildSystemPrompt();

      // First, check the local knowledge base
      const kbResponse = this.knowledgeBase.getResponse(message);
      if (kbResponse.confidence > 0.9) { // High confidence from KB
          return kbResponse;
      }
  
      try {
        if (provider === 'gemini') {
          return await this.getGeminiResponse(message, systemPrompt);
        }
        return {
          text: "This is a static response. Please select an AI provider.",
          confidence: 0.5,
          suggestions: ["What is diabetic retinopathy?"]
        };
      } catch (error) {
        console.error(`Error with ${provider}:`, error);
        return {
          text: "I'm sorry, something went wrong. Please try again later.",
          confidence: 0.3,
          suggestions: []
        };
      }
    }
  
    buildSystemPrompt() {
      return `You are a helpful assistant specialized in diabetic retinopathy. Respond kindly and informatively.`;
    }
  
    async getGeminiResponse(message: string, systemPrompt: string) {
      const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
      if (!GEMINI_API_KEY) {
        return {
          text: "Gemini API key not configured.",
          confidence: 0.3,
          suggestions: ["Try enabling providers"]
        };
      }
  
      try {
        const apiResponse = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
              contents: [{ parts: [{ text: `${systemPrompt}\nUser: ${message}` }] }],
            })
          }
        );
  
        if (!apiResponse.ok) {
          throw new Error(`Gemini API error: ${apiResponse.status}`);
        }
        
        const data = await apiResponse.json();
  
        console.log("Gemini API Response:", JSON.stringify(data, null, 2));
  
        try {
          const text = data.candidates[0].content.parts[0].text;
          if (text) {
             return { text: text.trim(), confidence: 0.85, suggestions: this.generateSuggestions() };
          }
        } catch (parseError) {
          console.error("Failed to parse Gemini response structure:", parseError);
          return { text: "An unexpected response format was received from the AI.", confidence: 0.2, suggestions: [] };
        }
        
        return { text: "An unexpected response format was received from the AI.", confidence: 0.2, suggestions: [] };
        
      } catch (error) {
        console.error("Gemini error", error);
        return { text: "Error contacting Gemini.", confidence: 0.3, suggestions: [] };
      }
    }
  
    generateSuggestions() {
      const suggestions = ["What are symptoms?", "Tell me about prevention", "Risk assessment"];
      return suggestions.sort(() => Math.random() - 0.5).slice(0, 3);
    }
  }
