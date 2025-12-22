
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import {
  continueChat as continueChatFlow
} from '@/services/chatbot/HybridAIService';
import { ChatMessage } from '@/lib/types';


export async function continueChat(
  prompt: string,
  history: ChatMessage[]
): Promise<string> {
  if (!prompt) {
    return "I can't help if you don't ask a question!";
  }
  return await continueChatFlow(prompt, history);
}
