
import { DRKnowledgeBase } from './DRKnowledgeBase';

export class HybridAIService {
    private knowledgeBase: DRKnowledgeBase;

    constructor(knowledgeBase: DRKnowledgeBase) {
      this.knowledgeBase = knowledgeBase;
      console.log('HybridAIService instance created.');
    }
  
    async getAIResponse(message: string, provider: 'gemini' | 'static') {
      // 1. Check the local knowledge base first
      const kbResponse = this.knowledgeBase.getResponse(message);

      // LOGIC FIX: Check if this is a conversation or a simple keyword search.
      // If the message has more than 5 words, it's likely a sentence requiring synthesis.
      const wordCount = message.trim().split(/\s+/).length;
      const isConversational = wordCount > 5;

      // 2. Static Short-Circuit
      // We ONLY return the static response immediately if:
      // A) It is a high confidence match (keyword found)
      // AND
      // B) It is NOT conversational (it is a short query like "Symptoms" or "What are stages?")
      if (kbResponse.confidence > 0.9 && !isConversational) { 
          return kbResponse;
      }
  
      // 3. Prepare Context for Gemini
      // If we found relevant info in the KB (confidence > 0.5), we pass it to Gemini.
      // This allows Gemini to answer "What should I do at proliferative stage?" using the KB's definitions.
      let contextInfo = "";
      if (kbResponse.confidence > 0.5) {
        contextInfo = kbResponse.text;
      }

      const systemPrompt = this.buildSystemPrompt(contextInfo);
  
      try {
        if (provider === 'gemini') {
          return await this.getGeminiResponse(message, systemPrompt);
        }
        
        // Fallback: If provider is static but query was conversational, return KB if relevant
        return kbResponse.confidence > 0.5 ? kbResponse : {
          text: "I'm not sure about that. Could you rephrase?",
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
  
    // Updated to accept context
    buildSystemPrompt(contextInfo: string) {
      let basePrompt = `You are a helpful, empathetic assistant specialized in diabetic retinopathy. Respond kindly and informatively.`;

      if (contextInfo) {
        basePrompt += `\n\nRELEVANT MEDICAL INFORMATION FROM KNOWLEDGE BASE:\n${contextInfo}\n\nINSTRUCTIONS: Use the information above to answer the user's question accurately. Adapt the tone to be conversational and address their specific personal situation directly.`;
      }

      return basePrompt;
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
  
        // console.log("Gemini API Response:", JSON.stringify(data, null, 2));
  
        try {
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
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
