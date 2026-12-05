"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAllowedCheckoutUrl } from "@/lib/checkout";

/**
 * Records who is about to pay (so the later Selar payment can be matched to
 * this account) and sends the student to Selar. Access is granted ONLY when a
 * verified payment event arrives server-side, never on return from Selar.
 */
export async function startCheckout(fd: FormData) {
  const productId = z.uuid().safeParse(fd.get("productId"));
  const courseSlug = z.string().regex(/^[a-z0-9-]+$/).safeParse(fd.get("courseSlug"));
  if (!productId.success || !courseSlug.success) redirect("/courses");

  const viewer = await requireViewer(`/courses/${courseSlug.data}`);
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("selar_products")
    .select("id, checkout_url, active, course_id")
    .eq("id", productId.data)
    .maybeSingle();
  if (!product?.active || !isAllowedCheckoutUrl(product.checkout_url)) redirect(`/courses/${courseSlug.data}?checkout=unavailable`);

  if (product.course_id) {
    const { data: hasAccess } = await supabase.rpc("can_access_course", { p_course: product.course_id });
    if (hasAccess) redirect("/dashboard");
  }

  const { error } = await supabase
    .from("checkout_intents")
    .insert({ user_id: viewer.id, selar_product_id: product.id, email_at_checkout: viewer.email });
  if (error) {
    console.error("checkout_intent_failed", error.code);
    redirect(`/courses/${courseSlug.data}?checkout=error`);
  }
  redirect(product.checkout_url);
}
