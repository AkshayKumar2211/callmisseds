'use client';

import { useEffect } from 'react';

interface GuideModalProps {
  onClose: () => void;
}

export default function GuideModal({ onClose }: GuideModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
    >
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 id="guide-title" className="text-lg font-semibold text-white">
            About this app
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-gray-800"
            aria-label="Close guide"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 text-sm text-gray-300 overflow-y-auto max-h-[70vh]">
          <section>
            <h3 className="text-white font-medium mb-2 flex items-center gap-2">
              <span className="text-indigo-400">✦</span> What you can do
            </h3>
            <ul className="space-y-2 pl-4">
              <li className="list-disc list-outside"><strong className="text-white">Chat</strong> — ask anything, get streaming answers from Kimi K2.7-Code.</li>
              <li className="list-disc list-outside"><strong className="text-white">Generate images</strong> — say &ldquo;draw a neon city&rdquo;, &ldquo;paint a sunset&rdquo;, or use <code className="bg-gray-800 px-1 rounded text-indigo-300">/image &lt;prompt&gt;</code>.</li>
              <li className="list-disc list-outside"><strong className="text-white">Analyze images</strong> — click the <span className="text-indigo-400">📎</span> button or paste an image, then ask about it.</li>
            </ul>
          </section>

          <section>
            <h3 className="text-white font-medium mb-2 flex items-center gap-2">
              <span className="text-indigo-400">✦</span> Models used
            </h3>
            <div className="space-y-2">
              <div className="bg-gray-800 rounded-lg px-4 py-3">
                <div className="text-white font-mono text-xs mb-1 text-indigo-300">kimi-k2.7-code</div>
                <div className="text-gray-400">Moonshot AI&apos;s 1T-parameter frontier model. Handles chat, reasoning, coding, and vision (image analysis).</div>
              </div>
              <div className="bg-gray-800 rounded-lg px-4 py-3">
                <div className="text-white font-mono text-xs mb-1 text-indigo-300">flux-2-klein-9b</div>
                <div className="text-gray-400">Black Forest Labs&apos; fast image generation model. Produces 1024×1024 PNG images from text prompts.</div>
              </div>
            </div>
          </section>

          <section>
            <h3 className="text-white font-medium mb-2 flex items-center gap-2">
              <span className="text-indigo-400">✦</span> Get your own API key
            </h3>
            <ol className="space-y-1.5 pl-4 list-decimal list-outside">
              <li>Visit <a href="https://app.callmissed.com" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">app.callmissed.com</a> and sign up for a free account.</li>
              <li>Go to <strong className="text-white">Settings → API Keys</strong> and create a new key (it starts with <code className="bg-gray-800 px-1 rounded text-indigo-300">cm_</code>).</li>
              <li>Set it as <code className="bg-gray-800 px-1 rounded text-indigo-300">CALLMISSED_API_KEY</code> in your <code className="bg-gray-800 px-1 rounded text-indigo-300">.env.local</code>.</li>
            </ol>
            <p className="mt-2 text-gray-400">
              Full API docs at{' '}
              <a href="https://docs.callmissed.com" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">
                docs.callmissed.com
              </a>.
            </p>
          </section>
        </div>

        <div className="px-6 py-4 border-t border-gray-800">
          <button
            onClick={onClose}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg px-4 py-2 font-medium transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
