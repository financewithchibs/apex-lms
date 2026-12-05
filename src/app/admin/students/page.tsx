import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const page = Math.max(0, Number(typeof sp.page === "string" ? sp.page : 0) || 0);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_users", { p_search: q, p_limit: 50, p_offset: page * 50 });
  if (error) throw new Error(error.code);
  return (
    <>
      <h1 className="text-3xl font-extrabold">Students and staff</h1>
      <form className="flex flex-wrap gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search by name, email or phone</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search by name, email or phone"
          className="min-h-11 flex-1 rounded-lg border border-line bg-white px-3 text-base" />
        <button className="min-h-11 rounded-lg bg-navy px-5 font-bold text-white">Search</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[680px] text-left text-[15px]">
          <thead className="bg-ivory text-sm text-slate">
            <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Active courses</th><th className="p-3">Status</th><th className="p-3">Joined</th></tr>
          </thead>
          <tbody>
            {(data ?? []).map((u) => (
              <tr key={u.id} className="border-t border-line-soft">
                <td className="p-3"><Link href={`/admin/students/${u.id}`} className="font-semibold text-navy underline">{u.full_name || "(no name)"}</Link></td>
                <td className="p-3">{u.email}</td>
                <td className="p-3 text-slate">{u.roles.join(", ")}</td>
                <td className="p-3">{u.active_enrolments}</td>
                <td className={`p-3 ${u.status === "suspended" ? "font-semibold text-red-700" : ""}`}>{u.status}</td>
                <td className="p-3 text-slate">{new Date(u.created_at).toLocaleDateString("en-GB")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3">
        {page > 0 && <Link href={`/admin/students?q=${encodeURIComponent(q)}&page=${page - 1}`} className="underline">← Previous</Link>}
        {(data ?? []).length === 50 && <Link href={`/admin/students?q=${encodeURIComponent(q)}&page=${page + 1}`} className="underline">Next →</Link>}
      </div>
    </>
  );
}
