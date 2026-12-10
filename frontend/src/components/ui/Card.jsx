export default function Card({ children, className = "", ...props }) {
  return (
    <div
      className={`rounded-2xl border border-[#dde4da] bg-white shadow-[0_8px_30px_rgba(29,52,32,0.08)] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
