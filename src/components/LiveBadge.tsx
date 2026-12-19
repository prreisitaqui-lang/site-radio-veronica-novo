export default function LiveBadge({ label = 'Ao vivo', className = '' }: { label?: string; className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 rounded-full bg-live px-3 py-1.5 text-[0.66rem] font-semibold uppercase leading-none tracking-[0.22em] text-white ${className}`}
    >
      <span className="relative flex size-2">
        <span className="rv-ping absolute inset-0 rounded-full bg-white" style={{ animation: 'rv-ping 1.8s ease-out infinite' }} />
        <span className="relative size-2 rounded-full bg-white" />
      </span>
      {label}
    </span>
  );
}
