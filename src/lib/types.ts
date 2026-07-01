export type MessageRole = 'user' | 'assistant';

export interface Message {
  id: string;
  role: MessageRole;
  type: 'text' | 'generated-image';
  content: string;
  // For user messages: base64 data URL of attached image
  attachedImage?: string;
  // For generated-image messages: b64_json from API
  imageData?: string;
  // Original prompt used to generate image
  imagePrompt?: string;
}

export interface ChatAPIMessage {
  role: MessageRole | 'system';
  content:
    | string
    | Array<
        | { type: 'text'; text: string }
        | { type: 'image_url'; image_url: { url: string } }
      >;
}

export interface ImageGenerationResponse {
  created: number;
  data: Array<{ b64_json: string; revised_prompt?: string | null }>;
}

export interface APIError {
  code: string;
  message: string;
  status: number;
}
