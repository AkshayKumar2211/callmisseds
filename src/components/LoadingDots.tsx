'use client';

export default function LoadingDots() {
  return (
    <div className="flex items-center gap-1 px-1 py-0.5" aria-label="Loading…">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2 w-2 rounded-full bg-gray-400 animate-bounce"
          style={{ animationDelay: `${i * 150}ms`, animationDuration: '1s' }}
        />
      ))}
    </div>
  );
}
