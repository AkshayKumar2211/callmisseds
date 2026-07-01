import OpenAI from 'openai';
import { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  const apiKey = process.env.CALLMISSED_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'CALLMISSED_API_KEY is not configured on the server.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  let prompt: string;
  try {
    const body = await request.json();
    prompt = body.prompt?.trim();
    if (!prompt) {
      return new Response(JSON.stringify({ error: 'prompt is required.' }), {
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

  try {
    const response = await client.images.generate({
      model: 'flux-2-klein-9b',
      prompt,
      n: 1,
      size: '1024x1024',
      response_format: 'b64_json',
    });

    const b64_json = response.data?.[0]?.b64_json;
    if (!b64_json) {
      return new Response(JSON.stringify({ error: 'No image data in response.' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ b64_json }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const apiErr = err as { status?: number; message?: string; error?: unknown };
    const status = apiErr.status ?? 500;
    const bodyStr = JSON.stringify(apiErr.error ?? apiErr.message ?? 'Unknown error');

    if (status === 402)
      return new Response(
        JSON.stringify({ error: 'Insufficient credits. Please top up your CallMissed account.' }),
        { status: 402, headers: { 'Content-Type': 'application/json' } }
      );
    if (status === 403)
      return new Response(
        JSON.stringify({ error: 'API key invalid or access denied.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    if (status === 429)
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded. Please wait and try again.' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );

    return new Response(
      JSON.stringify({ error: `Image generation failed (${status}): ${bodyStr}` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
