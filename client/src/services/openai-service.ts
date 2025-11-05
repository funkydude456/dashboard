/**
 * OpenAI Service - Client-side
 * Provides functionality for interacting with OpenAI API from the frontend
 */

export interface ChatCompletionParams {
  prompt: string;
  systemMessage?: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  language?: 'en' | 'hi' | 'mr';
}

export interface CompletionResponse {
  text: string;
  isError: boolean;
  status?: number;
  errorMessage?: string;
}

/**
 * Send a request to OpenAI for chat completion via backend API
 */
export async function getOpenAICompletion(params: ChatCompletionParams): Promise<CompletionResponse> {
  try {
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        text: "I'm unable to process advanced queries at the moment.",
        isError: true,
        status: response.status,
        errorMessage: errorData.message || "API request failed"
      };
    }

    const data = await response.json();
    return {
      text: data.text || data.message || "No response received",
      isError: false,
      status: response.status
    };
  } catch (error) {
    console.error('OpenAI service error:', error);
    return {
      text: "Connection error occurred while processing your request.",
      isError: true,
      errorMessage: error instanceof Error ? error.message : String(error)
    };
  }
}

/**
 * Detect language of text
 */
export function detectLanguage(text: string): 'en' | 'hi' | 'mr' {
  // Hindi Unicode range
  const hindiPattern = /[\u0900-\u097F]/;
  // Marathi Unicode range (overlaps with Hindi but has some specific characters)
  const marathiPattern = /[\u0900-\u097F]/;
  
  if (hindiPattern.test(text) || marathiPattern.test(text)) {
    // Basic heuristic: if contains common Marathi words, classify as Marathi
    const marathiWords = ['महाराष्ट्र', 'पाणी', 'गाव', 'योजना'];
    const hasMarathiWords = marathiWords.some(word => text.includes(word));
    return hasMarathiWords ? 'mr' : 'hi';
  }
  
  return 'en';
}

/**
 * Translate text using backend API
 */
export async function translateText(text: string, targetLanguage: 'en' | 'hi' | 'mr'): Promise<string> {
  try {
    const response = await fetch('/api/ai/translate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        targetLanguage
      }),
    });

    if (!response.ok) {
      console.warn('Translation failed, returning original text');
      return text;
    }

    const data = await response.json();
    return data.translatedText || text;
  } catch (error) {
    console.error('Translation error:', error);
    return text;
  }
}

/**
 * Language names mapping
 */
export const LANGUAGE_NAMES = {
  'en': 'English',
  'hi': 'Hindi', 
  'mr': 'Marathi'
};