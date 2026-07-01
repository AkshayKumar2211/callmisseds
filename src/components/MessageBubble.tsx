'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Message } from '@/lib/types';
import LoadingDots from './LoadingDots';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

function DownloadButton({ b64_json, prompt }: { b64_json: string; prompt: string }) {
  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${b64_json}`;
    link.download = `${prompt.slice(0, 40).replace(/[^a-z0-9]+/gi, '-')}.png`;
    link.click();
  };

  return (
    <button
      onClick={handleDownload}
      className="mt-2 inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-white bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg px-3 py-1.5 transition-colors"
    >
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      Download PNG
    </button>
  );
}

export default function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  if (message.type === 'generated-image') {
    return (
      <div className="flex justify-start">
        <div className="max-w-sm w-full">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex-shrink-0 flex items-center justify-center text-white text-xs font-bold">K</div>
            <span className="text-xs text-gray-500">Flux 2 Klein 9B</span>
          </div>
          <div className="bg-gray-800 border border-gray-700 rounded-2xl rounded-tl-sm overflow-hidden">
            {message.imageData ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${message.imageData}`}
                  alt={message.imagePrompt ?? 'Generated image'}
                  className="w-full object-cover"
                />
                <div className="px-3 pb-3 pt-2">
                  <p className="text-xs text-gray-400 italic mb-2">&ldquo;{message.imagePrompt}&rdquo;</p>
                  <DownloadButton b64_json={message.imageData} prompt={message.imagePrompt ?? 'image'} />
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3 p-4">
                <LoadingDots />
                <span className="text-sm text-gray-400">Generating image…</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[75%]">
          {message.attachedImage && (
            <div className="mb-2 flex justify-end">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={message.attachedImage}
                alt="Attached image"
                className="max-w-[200px] max-h-[200px] rounded-xl border border-gray-700 object-cover"
              />
            </div>
          )}
          {message.content && (
            <div className="bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed break-words">
              {message.content}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Assistant text message
  return (
    <div className="flex justify-start">
      <div className="max-w-[80%]">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex-shrink-0 flex items-center justify-center text-white text-xs font-bold">K</div>
          <span className="text-xs text-gray-500">Kimi K2.7-Code</span>
        </div>
        <div className="bg-gray-800 border border-gray-700 text-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed">
          {isStreaming && !message.content ? (
            <LoadingDots />
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ className, children, ...props }) {
                  const isInline = !className;
                  if (isInline) {
                    return (
                      <code className="bg-gray-700 text-indigo-300 px-1 py-0.5 rounded text-xs font-mono" {...props}>
                        {children}
                      </code>
                    );
                  }
                  return (
                    <div className="relative my-2">
                      <pre className="bg-gray-950 border border-gray-700 rounded-lg p-3 overflow-x-auto text-xs font-mono">
                        <code className={className} {...props}>{children}</code>
                      </pre>
                      <button
                        onClick={() => navigator.clipboard.writeText(String(children))}
                        className="absolute top-2 right-2 text-xs text-gray-500 hover:text-gray-300 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded px-2 py-0.5 transition-colors"
                      >
                        Copy
                      </button>
                    </div>
                  );
                },
                a({ href, children }) {
                  return (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">
                      {children}
                    </a>
                  );
                },
                ul({ children }) {
                  return <ul className="list-disc list-outside pl-4 space-y-1 my-2">{children}</ul>;
                },
                ol({ children }) {
                  return <ol className="list-decimal list-outside pl-4 space-y-1 my-2">{children}</ol>;
                },
                h1({ children }) { return <h1 className="text-base font-bold mt-3 mb-1">{children}</h1>; },
                h2({ children }) { return <h2 className="text-sm font-bold mt-3 mb-1">{children}</h2>; },
                h3({ children }) { return <h3 className="text-sm font-semibold mt-2 mb-1">{children}</h3>; },
                blockquote({ children }) {
                  return <blockquote className="border-l-2 border-indigo-500 pl-3 text-gray-400 my-2 italic">{children}</blockquote>;
                },
                table({ children }) {
                  return <div className="overflow-x-auto my-2"><table className="min-w-full text-xs border border-gray-700 rounded">{children}</table></div>;
                },
                th({ children }) {
                  return <th className="border border-gray-700 px-3 py-1.5 bg-gray-900 font-medium text-left">{children}</th>;
                },
                td({ children }) {
                  return <td className="border border-gray-700 px-3 py-1.5">{children}</td>;
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
          {isStreaming && message.content && (
            <span className="inline-block w-0.5 h-4 bg-indigo-400 ml-0.5 animate-pulse align-middle" />
          )}
        </div>
      </div>
    </div>
  );
}
