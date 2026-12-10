export default function Button({
  children,
  type = "button",
  variant = "primary",
  disabled = false,
  className = "",
  ...props
}) {
  const variants = {
    primary:
      "bg-[#174d38] text-white hover:bg-[#123d2d] focus-visible:ring-[#174d38]",
    secondary:
      "border border-[#ccd5ca] bg-white text-[#17231d] hover:bg-[#f4f6ef] focus-visible:ring-[#174d38]",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-bold transition disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
