import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CM Chat — AI Chatbot powered by CallMissed',
  description:
    'Chat, generate images, and analyze photos using Kimi K2.7-Code and Flux 2 Klein 9B via the CallMissed API.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="h-screen overflow-hidden font-sans antialiased">{children}</body>
    </html>
  );
}
