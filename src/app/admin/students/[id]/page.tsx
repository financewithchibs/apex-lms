import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice } from "@/lib/catalogue";
import { createClient } from "@/lib/supabase/server";
import { GrantForm, RevokeForm, StatusForm } from "./student-forms";

const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function StudentPage({ params }: PageProps<"/admin/students/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!profile) notFound();
  const [{ data: users }, { data: enrolments }, { data: payments }, { data: courses }, { data: logins }] = await Promise.all([
    supabase.rpc("admin_list_users", { p_user: id, p_limit: 1 }),
    supabase.from("enrolments").select("*, courses(title)").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("payments").select("*").eq("user_id", id).order("created_at", { ascending: false }),
    supabase.from("courses").select("id, title").order("title"),
    supabase.from("login_events").select("event, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(10),
  ]);
  const user = users?.[0];

  return (
    <>
      <Link href="/admin/students" className="text-sm font-medium text-gold-dark underline">← Students</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold">{profile.full_name || "(no name)"}</h1>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${profile.status === "active" ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{profile.status}</span>
      </div>
      <section className="grid gap-2 rounded-2xl border border-line bg-white p-5 text-[15px] sm:grid-cols-2">
        <p><strong>Email:</strong> {user?.email ?? "—"}</p>
        <p><strong>Phone:</strong> {profile.phone ?? "—"}</p>
        <p><strong>Roles:</strong> {user?.roles.join(", ") ?? "—"}</p>
        <p><strong>Joined:</strong> {fmt(profile.created_at)} · <strong>Last sign-in:</strong> {fmt(user?.last_sign_in_at ?? null)}</p>
        <div className="sm:col-span-2"><StatusForm userId={id} status={profile.status} /></div>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">Course access</h2>
        {(enrolments ?? []).length === 0 && <p className="text-slate">No enrolments.</p>}
        <ul className="flex flex-col gap-3">
          {(enrolments ?? []).map((e) => (
            <li key={e.id} className="flex flex-col gap-2 rounded-xl p-3 ring-1 ring-line-soft">
              <p className="font-semibold text-navy">{e.courses?.title}</p>
              <p className="text-sm text-slate">
                {e.source} · {e.status} · from {fmt(e.starts_at)} to {e.ends_at ? fmt(e.ends_at) : "no expiry"}{e.reason ? ` · ${e.reason}` : ""}
              </p>
              {e.status === "active" && <RevokeForm enrolmentId={e.id} />}
            </li>
          ))}
        </ul>
        <details className="rounded-xl border border-dashed border-line p-4">
          <summary className="cursor-pointer font-semibold text-navy">+ Grant complimentary or manual access</summary>
          <div className="pt-3"><GrantForm userId={id} courses={(courses ?? []).map((c) => ({ value: c.id, label: c.title }))} /></div>
        </details>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">Payments</h2>
        {(payments ?? []).length === 0 ? <p className="text-slate">No payments recorded.</p> : (
          <ul className="flex flex-col gap-2 text-[15px]">
            {(payments ?? []).map((p) => (
              <li key={p.id}>{fmt(p.paid_at ?? p.created_at)} · {formatPrice(p.amount_minor, p.currency)} · {p.status} · {p.match_status} · ref {p.selar_transaction_ref}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-xl font-bold">Recent sign-in activity</h2>
        {(logins ?? []).length === 0 ? <p className="text-slate">None recorded.</p> : (
          <ul className="text-[15px]">{(logins ?? []).map((l, i) => <li key={i}>{new Date(l.created_at).toLocaleString("en-GB")} · {l.event.replace("_", " ")}</li>)}</ul>
        )}
      </section>
    </>
  );
}
