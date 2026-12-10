export default function Logo({ className = "" }) {
  return (
    <img
      src="/logo.png"
      alt="LibraChat logo"
      className={`block h-auto max-w-full object-contain ${className}`}
    />
  );
}
