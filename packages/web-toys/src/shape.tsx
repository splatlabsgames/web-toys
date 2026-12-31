"use client";

const SHAPES = {
  circle: <circle cx="12" cy="12" r="9" />,
  square: <rect x="3.5" y="3.5" width="17" height="17" rx="2" />,
  triangle: <path d="M12 3l10 18H2z" />,
  star: (
    <path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z" />
  ),
  heart: (
    <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" />
  ),
  moon: <path d="M16 3a9 9 0 1 0 5 15.5A8 8 0 0 1 16 3z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="5" />
      <path
        d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2l2.9 2.9M16.9 16.9l2.9 2.9M4.2 19.8l2.9-2.9M16.9 7.1l2.9-2.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  tree: (
    <>
      <rect x="10.5" y="15" width="3" height="7" data-part="trunk" />
      <path d="M12 2l7 9h-4l5 6H4l5-6H5z" />
    </>
  ),
} as const;

/** A small picture drawn in code: a shape for a robot check, or a page's. */
export function Shape({
  shape,
  label,
}: {
  shape: keyof typeof SHAPES;
  /** What a screen reader says it is. With none, it is skipped. */
  label?: string;
}) {
  return (
    <svg
      className="splat-web-shape"
      data-shape={shape}
      viewBox="0 0 24 24"
      role={label === undefined ? undefined : "img"}
      aria-label={label}
      aria-hidden={label === undefined ? "true" : undefined}
    >
      {SHAPES[shape]}
    </svg>
  );
}
