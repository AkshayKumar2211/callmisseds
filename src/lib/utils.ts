export function generateId(): string {
  return Math.random().toString(36).slice(2, 11);
}

const IMAGE_KEYWORDS = [
  'draw ', 'draw me ', 'draw a ', 'draw an ',
  'generate image', 'generate a image', 'generate an image',
  'create image', 'create a image', 'create an image',
  'make image', 'make a image', 'make an image',
  'paint ', 'paint me ', 'paint a ', 'paint an ',
  'sketch ', 'illustrate ',
  'show me an image', 'show me a picture', 'show me a photo',
  'create a picture', 'generate a picture', 'make a picture',
  'image of ', 'picture of ',
  '/image ',
];

export function isImageRequest(message: string): boolean {
  const lower = message.toLowerCase().trim();
  return IMAGE_KEYWORDS.some((kw) => lower.startsWith(kw) || lower.includes(kw));
}

export function extractImagePrompt(message: string): string {
  const lower = message.toLowerCase();
  if (lower.startsWith('/image ')) {
    return message.slice(7).trim();
  }
  return message;
}

export function formatError(status: number, body: unknown): string {
  const bodyStr = typeof body === 'object' ? JSON.stringify(body) : String(body);

  if (status === 402) return 'Insufficient credits. Please top up your CallMissed account.';
  if (status === 401 || bodyStr.includes('invalid_api_key')) {
    return 'Invalid API key. Set a valid CALLMISSED_API_KEY in your .env.local file.';
  }
  if (status === 403) return 'Access denied. Check your CALLMISSED_API_KEY permissions.';
  if (status === 429) return 'Rate limit exceeded. Please wait a moment and try again.';

  if (bodyStr.includes('unsupported_image_input')) {
    return 'This image format is not supported. Please try JPEG or PNG.';
  }

  return `Request failed (${status}). Please try again.`;
}
