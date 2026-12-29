// The one decorative thing in the app: three rings, three bodies, turning slowly.
// It says what the app does (keeps you in orbit) without needing a caption.

export default function OrbitArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 480" className={className} fill="none" role="img" aria-label="Three rings turning slowly around a bright centre">
      <g stroke="#3346f2" strokeOpacity="0.55">
        <circle cx="240" cy="240" r="96" strokeWidth="1.5" />
        <circle cx="240" cy="240" r="158" strokeWidth="1.5" />
        <circle cx="240" cy="240" r="216" strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round" />
      </g>

      <circle cx="240" cy="240" r="46" fill="#3346f2" />
      <circle cx="240" cy="240" r="46" stroke="#fff" strokeOpacity="0.25" strokeWidth="1.5" />
      <path d="M222 224v22a18 18 0 0 0 36 0v-22" stroke="#fff" strokeWidth="6" strokeLinecap="round" />

      <g className="orbit-a">
        <circle cx="336" cy="240" r="11" fill="#ffc21a" />
      </g>
      <g className="orbit-b">
        <circle cx="240" cy="82" r="8" fill="#fff" />
        <circle cx="240" cy="398" r="5" fill="#8f9cff" />
      </g>
      <g className="orbit-c">
        <circle cx="456" cy="240" r="6" fill="#fff" fillOpacity="0.9" />
        <circle cx="62" cy="330" r="4" fill="#ffc21a" />
      </g>
    </svg>
  );
}
