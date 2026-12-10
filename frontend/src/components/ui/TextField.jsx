export default function TextField({
  label,
  id,
  error,
  className = "",
  ...props
}) {
  return (
    <label className={`grid gap-2 text-sm font-bold text-[#536158] ${className}`} htmlFor={id}>
      {label}
      <input
        id={id}
        className="min-h-11 w-full rounded-lg border border-[#ccd5ca] bg-white px-3 py-2 text-[#17231d] outline-none transition focus:border-[#174d38] focus:ring-2 focus:ring-[#174d38]/20"
        {...props}
      />
      {error && <span className="text-sm font-normal text-[#9c2f2f]">{error}</span>}
    </label>
  );
}
