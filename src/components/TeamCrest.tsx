interface TeamCrestProps {
  name: string;
  highlighted?: boolean;
  size?: 'sm' | 'md';
}

function getInitials(name: string): string {
  const cleaned = name
    .replace(/^team\s+/i, '')
    .trim();
  const source = cleaned || name.trim();
  const words = source.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase() || 'TM';
}

export function TeamCrest({
  name,
  highlighted = false,
  size = 'md',
}: TeamCrestProps) {
  const initials = getInitials(name);
  const sizeClass =
    size === 'sm' ? 'h-8 w-8 text-sm' : 'h-10 w-10 text-base';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border font-[var(--font-display)] font-bold tracking-wider shadow-xs transition-colors duration-150 ${sizeClass} ${
        highlighted
          ? 'border-blue-300 bg-blue-50/90 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
          : 'border-white/90 bg-white/80 text-slate-800 dark:border-white/15 dark:bg-white/10 dark:text-slate-100'
      }`}
    >
      {initials}
    </span>
  );
}
