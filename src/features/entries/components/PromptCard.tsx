type PromptCardProps = {
  prompt: string;
  onRefresh: () => void;
};

// ENT-2: prompt harian di kartu bergaris putus; ↻ menggantinya secara acak
export function PromptCard({ prompt, onRefresh }: PromptCardProps) {
  return (
    <section
      aria-label="prompt hari ini"
      className="flex items-center gap-3 rounded-[18px] border-[1.5px] border-dashed border-dash-strong bg-card px-3.5 py-3"
    >
      <div className="flex grow flex-col gap-0.5">
        <span className="font-hand text-[17px] text-accent">prompt hari ini ✦</span>
        <p aria-live="polite" className="font-serif text-[17px] leading-[1.35]">
          {prompt}
        </p>
      </div>
      <button
        type="button"
        aria-label="ganti prompt"
        onClick={onRefresh}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-soft text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 12a8 8 0 1 1-2.3-5.6" />
          <path d="M20 4v5h-5" />
        </svg>
      </button>
    </section>
  );
}
