'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type { Message, ChatAPIMessage } from '@/lib/types';
import { generateId, isImageRequest, extractImagePrompt, formatError } from '@/lib/utils';
import MessageBubble from './MessageBubble';
import GuideModal from './GuideModal';

const WELCOME_SUGGESTIONS = [
  'Explain how async/await works in JavaScript',
  'Draw a neon city skyline at night',
  'Write a Python function to reverse a linked list',
  'What is the difference between TCP and UDP?',
];

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Paste image from clipboard
  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.items ?? [])
        .find((item) => item.type.startsWith('image/'))
        ?.getAsFile();
      if (file) {
        e.preventDefault();
        readImageFile(file);
      }
    };
    window.addEventListener('paste', handler);
    return () => window.removeEventListener('paste', handler);
  }, []);

  function readImageFile(file: File) {
    if (!file.type.startsWith('image/')) {
      setError('Only image files are supported for vision.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setAttachedImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) readImageFile(file);
    e.target.value = '';
  }

  function removeAttachment() {
    setAttachedImage(null);
  }

  async function sendChatMessage(userMessage: Message, apiMessages: ChatAPIMessage[]) {
    const assistantId = generateId();
    setStreamingId(assistantId);
    setMessages((prev) => [
      ...prev,
      { id: assistantId, role: 'assistant', type: 'text', content: '' },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const json = await response.json().catch(() => ({}));
        throw new Error(json.error ?? `HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') break;

          try {
            const parsed = JSON.parse(data);
            if (parsed.error) {
              throw new Error(formatError(parsed.status, parsed.body));
            }
            if (parsed.content) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + parsed.content }
                    : m
                )
              );
            }
          } catch (parseErr) {
            if ((parseErr as Error).message !== 'Unexpected end of JSON input') {
              throw parseErr;
            }
          }
        }
      }
    } catch (err: unknown) {
      if ((err as Error).name === 'AbortError') return;
      const msg = (err as Error).message ?? 'Something went wrong.';
      setError(msg);
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setStreamingId(null);
      abortRef.current = null;
    }
  }

  async function sendImageGeneration(userMessage: Message, prompt: string) {
    const imageId = generateId();
    setMessages((prev) => [
      ...prev,
      {
        id: imageId,
        role: 'assistant',
        type: 'generated-image',
        content: '',
        imagePrompt: prompt,
      },
    ]);

    try {
      const response = await fetch('/api/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const json = await response.json();

      if (!response.ok || json.error) {
        throw new Error(json.error ?? `HTTP ${response.status}`);
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === imageId ? { ...m, imageData: json.b64_json } : m
        )
      );
    } catch (err: unknown) {
      const msg = (err as Error).message ?? 'Image generation failed.';
      setError(msg);
      setMessages((prev) => prev.filter((m) => m.id !== imageId));
    }
  }

  async function handleSubmit(text?: string) {
    const content = (text ?? input).trim();
    if ((!content && !attachedImage) || isLoading) return;

    setError(null);
    setInput('');
    setIsLoading(true);

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      type: 'text',
      content,
      attachedImage: attachedImage ?? undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    setAttachedImage(null);

    // Build API message history (text messages only; generated-image entries have no API representation)
    const apiMessages: ChatAPIMessage[] = messages
      .filter((m) => m.type === 'text')
      .map((m) => ({
        role: m.role,
        content: m.attachedImage
          ? [
              { type: 'image_url' as const, image_url: { url: m.attachedImage } },
              ...(m.content ? [{ type: 'text' as const, text: m.content }] : []),
            ]
          : m.content,
      }));

    // Add current user message
    const currentApiMessage: ChatAPIMessage = {
      role: 'user',
      content: userMessage.attachedImage
        ? [
            { type: 'image_url' as const, image_url: { url: userMessage.attachedImage } },
            ...(content ? [{ type: 'text' as const, text: content }] : []),
          ]
        : content,
    };
    apiMessages.push(currentApiMessage);

    try {
      if (isImageRequest(content) && !userMessage.attachedImage) {
        const prompt = extractImagePrompt(content);
        await sendImageGeneration(userMessage, prompt);
      } else {
        await sendChatMessage(userMessage, apiMessages);
      }
    } finally {
      setIsLoading(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    setStreamingId(null);
    setIsLoading(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  // Auto-resize textarea
  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
  }

  const isEmpty = messages.length === 0;

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="flex-shrink-0 flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white leading-none">CM Chat</h1>
            <p className="text-xs text-gray-500 mt-0.5">Powered by CallMissed API</p>
          </div>
        </div>

        <button
          onClick={() => setShowGuide(true)}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg px-3 py-1.5 transition-colors"
          aria-label="Open app guide"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="hidden sm:inline">How to use</span>
        </button>
      </header>

      {/* Messages area */}
      <main className="flex-1 overflow-y-auto">
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center h-full px-4 py-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mb-5 shadow-xl shadow-indigo-500/20">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">What can I help you with?</h2>
            <p className="text-gray-400 text-sm max-w-sm mb-8">
              Chat, generate images, or upload a photo to analyze. Ask anything.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl">
              {WELCOME_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSubmit(s)}
                  className="text-left text-sm text-gray-300 bg-gray-800/60 hover:bg-gray-800 border border-gray-700 hover:border-gray-600 rounded-xl px-4 py-3 transition-all hover:text-white"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isStreaming={streamingId === message.id}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </main>

      {/* Error banner */}
      {error && (
        <div className="flex-shrink-0 mx-4 mb-2 flex items-start gap-2.5 bg-red-950/60 border border-red-800/60 text-red-300 rounded-xl px-4 py-3 text-sm">
          <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)} className="flex-shrink-0 text-red-400 hover:text-red-200 transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="flex-shrink-0 px-4 sm:px-6 pb-4 sm:pb-6 pt-2">
        <div className="max-w-3xl mx-auto">
          {/* Image attachment preview */}
          {attachedImage && (
            <div className="mb-2 flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={attachedImage}
                alt="Attachment preview"
                className="w-12 h-12 object-cover rounded-lg border border-gray-700"
              />
              <span className="text-xs text-gray-400 flex-1">Image attached</span>
              <button
                onClick={removeAttachment}
                className="text-gray-500 hover:text-gray-300 transition-colors p-1"
                aria-label="Remove attachment"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}

          <div className="flex items-end gap-2 bg-gray-800 border border-gray-700 rounded-2xl px-3 py-2.5 focus-within:border-indigo-500 transition-colors shadow-lg">
            {/* Image upload button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-shrink-0 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors mb-0.5"
              aria-label="Attach image"
              title="Attach image (or paste from clipboard)"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-hidden="true"
            />

            <textarea
              ref={inputRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={attachedImage ? 'Ask about this image…' : 'Message CM Chat… (Shift+Enter for new line)'}
              rows={1}
              className="flex-1 bg-transparent resize-none outline-none text-sm text-gray-100 placeholder-gray-500 min-h-[32px] max-h-40 py-1"
              disabled={isLoading && !streamingId}
            />

            {/* Stop / Send button */}
            {streamingId ? (
              <button
                onClick={handleStop}
                className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors mb-0.5"
                aria-label="Stop generation"
                title="Stop generation"
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
              </button>
            ) : (
              <button
                onClick={() => handleSubmit()}
                disabled={(!input.trim() && !attachedImage) || isLoading}
                className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg transition-colors mb-0.5"
                aria-label="Send message"
                title="Send message (Enter)"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
              </button>
            )}
          </div>

          <p className="text-xs text-center text-gray-600 mt-2">
            Say &ldquo;draw a sunset&rdquo; to generate an image · Attach an image to ask about it
          </p>
        </div>
      </div>

      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
    </div>
  );
}
