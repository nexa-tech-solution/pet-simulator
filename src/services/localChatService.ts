import type { MLCEngine } from '@mlc-ai/web-llm';
import type { ChatMessage } from '@/utils/helpers/chat-prompt.helper';

/**
 * On-device fallback for when every server provider is out of quota. Runs in the
 * USER's browser via WebGPU; nothing is sent anywhere once the model is cached.
 *
 * shortcut: one small model (Qwen3 0.6B, Apache 2.0) for every device; offer a
 * bigger one for desktops if replies feel too weak.
 */
export const LOCAL_MODEL_ID = 'Qwen3-0.6B-q4f16_1-MLC';
export const LOCAL_MODEL_SIZE_LABEL = '~500 MB';

/** WebGPU is the hard requirement; RN WebViews and older browsers lack it. */
export const isLocalChatSupported = () => typeof navigator !== 'undefined' && 'gpu' in navigator;

// The library is several MB, so it is only fetched the first time it is needed.
const loadWebLLM = () => import('@mlc-ai/web-llm');

export const isLocalModelDownloaded = async () => {
  if (!isLocalChatSupported()) return false;
  const { hasModelInCache } = await loadWebLLM();
  return hasModelInCache(LOCAL_MODEL_ID).catch(() => false);
};

let enginePromise: Promise<MLCEngine> | null = null;

const getEngine = (onProgress?: (ratio: number) => void) => {
  enginePromise ??= loadWebLLM().then(({ CreateMLCEngine }) =>
    CreateMLCEngine(LOCAL_MODEL_ID, { initProgressCallback: (report) => onProgress?.(report.progress) }),
  );
  // A failed load (no space, GPU lost) must not poison every later attempt.
  enginePromise.catch(() => (enginePromise = null));
  return enginePromise;
};

/** Qwen3 may still open a reasoning block; the pet should never show it. */
const stripThinking = (text: string) => text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trimStart();

export const sendLocalMessage = async (
  messages: ChatMessage[],
  onDelta: (partial: string) => void,
  onProgress?: (ratio: number) => void,
): Promise<string> => {
  const engine = await getEngine(onProgress);
  const chunks = await engine.chat.completions.create({
    messages,
    stream: true,
    temperature: 0.8,
    max_tokens: 300,
    extra_body: { enable_thinking: false },
  });
  let raw = '';
  for await (const chunk of chunks) {
    raw += chunk.choices[0]?.delta?.content ?? '';
    const shown = stripThinking(raw);
    if (shown) onDelta(shown);
  }
  return stripThinking(raw);
};
