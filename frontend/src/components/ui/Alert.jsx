export default function Alert({ children, tone = "error" }) {
  const tones = {
    error: "border-[#efcaca] bg-[#fff5f5] text-[#9c2f2f]",
    success: "border-[#bdd2c4] bg-[#edf6ef] text-[#315c48]",
  };

  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${tones[tone]}`}>
      {children}
    </div>
  );
}
