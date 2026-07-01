# CM Chat

A full-featured AI chatbot built with **Next.js App Router** and the **CallMissed API**. Supports streaming chat, AI image generation, and vision (image analysis) — all through secure server-side route handlers.

## Features

| Feature | Model | Details |
|---|---|---|
| Streaming chat | `kimi-k2.7-code` | SSE streaming, markdown rendering, copy-code buttons |
| Image generation | `flux-2-klein-9b` | Keyword detection, b64_json decode, PNG download |
| Vision / image input | `kimi-k2.7-code` | File upload or clipboard paste, multimodal messages |
| Stop generation | — | AbortController cancels in-flight stream |
| Error handling | — | 401/402/403/429/unsupported\_image\_input |

## Quick start

```bash
# 1. Install
npm install

# 2. Set your API key (get one free at https://app.callmissed.com)
cp .env.local.example .env.local
# edit .env.local → CALLMISSED_API_KEY=cm_your_key

# 3. Run
npm run dev
```

Open http://localhost:3000.

## How to get a CallMissed API key

1. Sign up at [app.callmissed.com](https://app.callmissed.com) — the free tier includes both models used here.
2. Go to **Settings → API Keys** and generate a new key. It starts with `cm_`.
3. Paste it in `.env.local` as `CALLMISSED_API_KEY`.

Full API reference: [docs.callmissed.com](https://docs.callmissed.com).

## Architecture

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts      # Streaming chat endpoint (SSE)
│   │   └── images/route.ts    # Image generation endpoint
│   ├── layout.tsx
│   ├── page.tsx               # Thin server component shell
│   └── globals.css
├── components/
│   ├── ChatInterface.tsx      # Main client component — all state lives here
│   ├── MessageBubble.tsx      # Renders text (with markdown) or generated images
│   ├── GuideModal.tsx         # In-app guide / how-to panel
│   └── LoadingDots.tsx        # Animated loading indicator
└── lib/
    ├── types.ts               # Shared TypeScript types
    └── utils.ts               # generateId, isImageRequest, formatError
```

**Key decisions:**

- **API key stays server-side.** The browser only ever calls `/api/chat` and `/api/images` — the `cm_` key is only read from `process.env` inside route handlers and never serialized to any client bundle.
- **Streaming via ReadableStream.** The `/api/chat` route handler wraps the OpenAI SDK async iterator in a `ReadableStream` and returns `text/event-stream`. The client reads it with `response.body.getReader()` and a `TextDecoder`, accumulating SSE lines into messages in-place so text appears word-by-word.
- **Image intent detection.** A list of keyword prefixes (`draw`, `paint`, `sketch`, `generate image`, `/image`, …) routes the message to the image API instead of chat. This avoids a round-trip to the LLM to classify intent while covering natural-language phrasing. Users can also use the explicit `/image <prompt>` syntax.
- **Vision via base64 data URLs.** Uploaded/pasted images are read client-side with `FileReader` into a `data:image/*;base64,...` URL. This is sent directly in the `image_url` content block — no separate upload step needed and no server storage.
- **Conversation history.** All `type: 'text'` messages (user + assistant) are forwarded as the `messages` array on every request. Generated-image entries are display-only and excluded from the API payload.
- **Error surface.** The streaming route encodes errors as SSE data frames (`{error:true, status, body}`) so the client can parse and display them inline rather than crashing the stream. The images route uses normal HTTP error codes. Both feed the same `formatError()` helper that translates status codes and known error strings into user-friendly messages.

## How AI tools were used

This project was built entirely with **Claude Code** (Anthropic's CLI coding agent):

- Fetched and parsed the CallMissed API documentation to extract endpoint specs, models, and authentication details.
- Scaffolded the Next.js project and designed the full file structure.
- Wrote all TypeScript — route handlers, client components, streaming logic, error handling.
- Debugged a missing `next` binary caused by a dependency reinstall, and a TypeScript error from a pre-build generated type declaration.
- Iterated on the UI design to reach a polished dark-theme layout with responsive considerations, accessible states, and inline markdown rendering.

## Deployment (Vercel)

```bash
vercel deploy
# Set CALLMISSED_API_KEY in Vercel project environment variables
```

Or click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)
