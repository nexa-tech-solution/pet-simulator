import { MAX_HISTORY_MESSAGES } from '@/utils/constants/llm.constant';
import { SYSTEM_PROMPT } from '@/utils/constants/pet.constant';

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export type ChatPromptInput = {
  petName?: string;
  displayName?: string;
  personality?: string;
  /** Client-built pet status line (stats, level, streak). */
  context?: string;
  message: string;
  history?: { role: 'user' | 'pet'; text: string }[];
};

/** One prompt for both the server chain and the on-device fallback, so the pet sounds the same either way. */
export const buildChatMessages = (input: ChatPromptInput): ChatMessage[] => {
  const petName = input.petName ?? 'Pet';
  const displayName = input.displayName ?? petName;
  const nameInstruction = displayName !== petName ? `Your current name is ${displayName}. The user renamed you from ${petName}.` : '';
  // Client-supplied, so capped; it only ever informs the pet's mood.
  const context =
    typeof input.context === 'string' && input.context ? `${input.context.slice(0, 300)} Let it colour your mood only when it feels natural.` : '';

  return [
    { role: 'system', content: [input.personality, nameInstruction, context, SYSTEM_PROMPT].filter(Boolean).join('\n') },
    ...(input.history ?? [])
      .slice(-MAX_HISTORY_MESSAGES)
      .map<ChatMessage>((m) => ({ role: m.role === 'pet' ? 'assistant' : 'user', content: m.text })),
    { role: 'user', content: input.message },
  ];
};
