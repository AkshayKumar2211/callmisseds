import OpenAI from 'openai';
import { NextRequest } from 'next/server';
import type { ChatAPIMessage } from '@/lib/types';

const SYSTEM_PROMPT = `You are a helpful AI assistant powered by Kimi K2.7, a frontier 1T-parameter model by Moonshot AI. You excel at coding, reasoning, and complex problem-solving.

You can also generate images! When a user asks you to draw, paint, or generate an image, let them know you'll create it for them. The app will automatically route image requests to the image generation model (Flux 2 Klein 9B).

When users share images with you, describe what you see and answer their questions about the image accurately.

Be concise, helpful, and friendly.`;

export async function POST(request: NextRequest) {
  const apiKey = process.env.CALLMISSED_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'CALLMISSED_API_KEY is not configured on the server.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  let messages: ChatAPIMessage[];
  try {
    const body = await request.json();
    messages = body.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'messages array is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const client = new OpenAI({
    apiKey,
    baseURL: 'https://api.callmissed.com/v1',
  });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: string) =>
        controller.enqueue(encoder.encode(`data: ${data}\n\n`));

      try {
        const completion = await client.chat.completions.create({
          model: 'kimi-k2.7-code',
          messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages] as OpenAI.ChatCompletionMessageParam[],
          stream: true,
        });

        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) {
            send(JSON.stringify({ content: delta }));
          }
          if (chunk.choices[0]?.finish_reason === 'stop') {
            send('[DONE]');
          }
        }
      } catch (err: unknown) {
        const apiErr = err as { status?: number; message?: string; error?: unknown };
        const status = apiErr.status ?? 500;
        const errorBody = JSON.stringify(apiErr.error ?? apiErr.message ?? 'Unknown error');
        send(JSON.stringify({ error: true, status, body: errorBody }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
