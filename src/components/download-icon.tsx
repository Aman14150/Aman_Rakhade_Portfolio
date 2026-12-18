// Lucide's "download" paths, with the arrow in its own group so CSS can drop it into the tray on hover.
export function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`download-icon ${className ?? ""}`}
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <g className="download-icon-arrow">
        <path d="M12 15V3" />
        <path d="m7 10 5 5 5-5" />
      </g>
    </svg>
  );
}
