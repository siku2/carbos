export interface IconProps {
  size?: string;
  className?: string;
  color?: string;
}

// The sizes Discord passes to its own icons.
const sizes: Record<string, number> = {
  xs: 16,
  sm: 18,
  refresh_sm: 20,
  md: 24,
};

function icon(label: string, path: string) {
  return ({ size = "md", className, color }: IconProps) => {
    const px = sizes[size] ?? 24;
    return (
      <svg
        className={className}
        width={px}
        height={px}
        viewBox="0 0 24 24"
        fill={color ?? "currentColor"}
        fillRule="evenodd"
      >
        <title>{label}</title>
        <path d={path} />
      </svg>
    );
  };
}

export const HistoryIcon = icon(
  "Activity",
  "M13 3a9 9 0 0 0-9 9H1l4 4 4-4H6a7 7 0 1 1 2.05 4.95l-1.42 1.42A9 9 0 1 0 13 3Zm-1 5v5.41l4.3 2.58.73-1.22-3.53-2.12V8H12Z",
);

export const SpeakerIcon = icon(
  "Voice",
  "M12 3.5a1 1 0 0 0-1.63-.78L5.65 6.5H3a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h2.65l4.72 3.78A1 1 0 0 0 12 20.5v-17Zm3.54 3.96a1 1 0 0 1 1.41 0 6.5 6.5 0 0 1 0 9.08 1 1 0 0 1-1.41-1.41 4.5 4.5 0 0 0 0-6.26 1 1 0 0 1 0-1.41Z",
);

export const ControllerIcon = icon(
  "Game",
  "M7 6h10a5 5 0 0 1 4.9 6l-1 5a3 3 0 0 1-5.2 1.4L14 16.5h-4l-1.7 1.9A3 3 0 0 1 3.1 17l-1-5A5 5 0 0 1 7 6Zm1 3v2H6v2h2v2h2v-2h2v-2h-2V9H8Zm8 0a1.25 1.25 0 1 0 0 2.5A1.25 1.25 0 0 0 16 9Zm2 3a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5Z",
);

export const ChevronIcon = icon(
  "Open",
  "M5.3 9.3a1 1 0 0 1 1.4 0l5.3 5.29 5.3-5.3a1 1 0 1 1 1.4 1.42l-6 6a1 1 0 0 1-1.4 0l-6-6a1 1 0 0 1 0-1.42Z",
);
