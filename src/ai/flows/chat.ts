
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

const ChatHistorySchema = z.array(ChatMessageSchema);

export const chatFlow = ai.defineFlow(
  {
    name: 'chatFlow',
    inputSchema: z.object({
      history: ChatHistorySchema,
      prompt: z.string(),
    }),
    outputSchema: z.string(),
  },
  async ({ history, prompt }) => {
    const llmHistory = history.map((msg) => ({
      role: msg.role === 'user' ? ('user' as const) : ('model' as const),
      content: [{ text: msg.content }],
    }));

    const response = await ai.generate({
      prompt,
      history: llmHistory,
    });

    return response.text;
  }
);

export async function continueChat(
  prompt: string,
  history: ChatMessage[]
): Promise<string> {
  // This is intentionally left blank to disable the chatbot
  return "Chatbot is currently disabled.";
}
