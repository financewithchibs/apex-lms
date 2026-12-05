import Link from "next/link";

export function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  const left = tone === "light" ? "#FFFFFF" : "#0B1C3F";
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Apex Accounting Academy home">
      <svg width="32" height="28" viewBox="0 0 36 32" aria-hidden="true">
        <polygon points="18,0 0,32 18,32" fill={left} />
        <polygon points="18,0 36,32 18,32" fill="#C99A2E" />
      </svg>
      <span className={`font-display text-lg font-extrabold tracking-[4px] ${tone === "light" ? "text-white" : "text-navy"}`}>
        APE<span className={tone === "light" ? "text-gold-light" : "text-gold"}>X</span>
      </span>
    </Link>
  );
}
