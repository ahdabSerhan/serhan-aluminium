// A framed opening: a divided window on one side, a door leaf swung open on the other.
export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="miter">
        <path className="draw" pathLength={1} d="M4 4H36V36H4Z" />
        <path className="draw" pathLength={1} d="M20 4V36M4 20H20" />
      </g>
      <path className="leaf" d="M20 4L32 9V31L20 36Z" fill="currentColor" />
      <circle className="leaf" cx="29" cy="20" r="1.4" fill="#fff" />
    </svg>
  );
}
