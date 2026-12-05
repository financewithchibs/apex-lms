import { useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

const base = "rounded-lg border border-line bg-white px-3 text-base text-ink outline-none focus:border-gold aria-invalid:border-red-700";

function Wrap({ id, label, error, hint, children }: { id: string; label: string; error?: string[]; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-navy">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-sm text-slate">{hint}</p>}
      {error?.length ? <p id={`${id}-err`} className="text-sm font-medium text-red-700">{error[0]}</p> : null}
    </div>
  );
}

function describedBy(id: string, error?: string[], hint?: string) {
  return [error?.length ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
}

type Common = { label: string; name: string; error?: string[]; hint?: string };

export function Input({ label, name, error, hint, ...p }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <input id={id} name={name} aria-describedby={describedBy(id, error, hint)} aria-invalid={error?.length ? true : undefined} className={`${base} min-h-11`} {...p} />
    </Wrap>
  );
}

export function TextArea({ label, name, error, hint, ...p }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <textarea id={id} name={name} aria-describedby={describedBy(id, error, hint)} aria-invalid={error?.length ? true : undefined} className={`${base} min-h-28 py-2`} {...p} />
    </Wrap>
  );
}

export function Select({
  label, name, error, hint, options, ...p
}: Common & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <Wrap id={id} label={label} error={error} hint={hint}>
      <select id={id} name={name} aria-describedby={describedBy(id, error, hint)} className={`${base} min-h-11`} {...p}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Wrap>
  );
}

export const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "published" ? "bg-green-100 text-green-900" : status === "archived" ? "bg-slate-200 text-slate-700" : "bg-amber-100 text-amber-900";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${cls}`}>{status}</span>;
}
