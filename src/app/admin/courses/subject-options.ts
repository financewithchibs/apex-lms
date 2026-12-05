import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function subjectOptions() {
  const supabase = await createClient();
  const { data } = await supabase.from("subjects").select("id, name, code, exam_levels(name, qualifications(name))").order("name");
  return (data ?? []).map((s) => ({
    value: s.id,
    label: [s.exam_levels?.qualifications?.name, s.exam_levels?.name, `${s.code ? s.code + " " : ""}${s.name}`].filter(Boolean).join(" › "),
  }));
}
