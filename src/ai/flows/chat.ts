
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { DRKnowledgeBase } from '@/services/chatbot/DRKnowledgeBase';
import { ChatMessage, ChatMessageSchema } from '@/lib/types';

const ChatHistorySchema = z.array(ChatMessageSchema);

const structuredResponseSchema = z.object({
  isMedicalQuery: z
    .boolean()
    .describe(
      'Is the user asking a question about diabetic retinopathy or a related medical topic?'
    ),
  response: z.string().describe('The answer to the user query.'),
});

const isMedicalQueryPrompt = ai.definePrompt({
  name: 'isMedicalQuery',
  input: {
    schema: z.object({
      history: ChatHistorySchema,
      prompt: z.string(),
    }),
  },
  output: {
    schema: structuredResponseSchema,
  },
  prompt: `You are an AI assistant for the SightRisk application, which helps screen for Diabetic Retinopathy.
  Your primary function is to determine if a user's question is about a medical topic related to diabetes, eyes, or diabetic retinopathy.

  Analyze the following user prompt and conversation history.
  - If the prompt is a medical question, set isMedicalQuery to true and provide a helpful, factual answer based on your knowledge.
  - If the prompt is NOT a medical question (e.g., a general greeting, question about the app, or off-topic), set isMedicalQuery to false and provide a friendly, non-medical response.
  
  For example:
  - "What are the symptoms of DR?" -> isMedicalQuery: true
  - "Hi there!" -> isMedicalQuery: false
  - "How do I use this app?" -> isMedicalQuery: false

  History:
  {{#each history}}
  {{#if (eq role 'user')}}
  User: {{{content}}}
  {{else}}
  Assistant: {{{content}}}
  {{/if}}
  {{/each}}

  User Prompt:
  {{{prompt}}}
  `,
});

export async function continueChat(
  prompt: string,
  history: ChatMessage[]
): Promise<string> {
  if (!prompt) {
    return "I can't help if you don't ask a question!";
  }
  
  const { output } = await isMedicalQueryPrompt({ history, prompt });
  if (output === null) {
    return "I'm sorry, I was unable to process that. Could you please rephrase?";
  }

  if (output.isMedicalQuery) {
    const knowledgeBaseResponse =
      DRKnowledgeBase.getInstance().searchKnowledgeBase(prompt);
    if (knowledgeBaseResponse) {
      return knowledgeBaseResponse;
    }
  }

  return output.response;
}

    