import Logo from "../Logo";

export default function LoadingState({ label = "Loading…", fullScreen = false, compact = false }) {
  return (
    <div
      className={`loading-state${fullScreen ? " loading-state--screen" : ""}${compact ? " loading-state--compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      {fullScreen && <Logo className="w-36 sm:w-44" />}
      <span className="loading-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
