import Card from "./Card";

export default function EmptyState({ title, description, className = "", inline = false }) {
  const content = (
    <>
      <h2 className="text-xl font-extrabold text-libra-green-dark">{title}</h2>
      <p className="mt-2 text-[#536158]">{description}</p>
    </>
  );

  if (inline) {
    return <div className={`empty-state text-center ${className}`}>{content}</div>;
  }

  return <Card className={`empty-state p-6 text-center ${className}`}>{content}</Card>;
}
