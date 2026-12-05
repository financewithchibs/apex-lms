import "server-only";
import { z } from "zod";
import { requireAdmin, requireSuperAdmin, type Viewer } from "@/lib/auth";
import type { FormState } from "@/components/forms/fields";

/** Turn FormData into a plain object (repeated keys become arrays). */
export function formObject(fd: FormData) {
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v !== "string" || k.startsWith("$ACTION")) continue;
    const prev = out[k];
    out[k] = prev === undefined ? v : Array.isArray(prev) ? [...prev, v] : [prev, v];
  }
  return out;
}

const DB_MESSAGES: Record<string, string> = {
  "23505": "That value is already in use (for example, a duplicate slug or position).",
  "23503": "This item is still referenced by other records, so it cannot be removed.",
  "23514": "", // check violations: use the database message (e.g. AQM gate)
  "42501": "You do not have permission to do that.",
};

/** Convert a Postgres error into a safe, helpful message. */
export function dbErrorMessage(error: { code?: string; message: string }) {
  const known = error.code ? DB_MESSAGES[error.code] : undefined;
  if (known === "") return error.message;
  if (known) return known;
  console.error("admin_db_error", error.code);
  return "Something went wrong saving this. Please try again.";
}

/**
 * Wraps an admin server action: checks the role on the server, validates
 * input with zod, and maps errors to FormState. RLS re-checks in the database.
 */
export function adminAction<S extends z.ZodType>(
  schema: S,
  handler: (data: z.infer<S>, viewer: Viewer) => Promise<FormState | void>,
  opts: { superAdmin?: boolean } = {},
) {
  return async (_prev: FormState, fd: FormData): Promise<FormState> => {
    const viewer = opts.superAdmin ? await requireSuperAdmin() : await requireAdmin();
    const raw = formObject(fd);
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return { message: "Please correct the highlighted fields.", errors: z.flattenError(parsed.error).fieldErrors as FormState["errors"] };
    }
    const result = await handler(parsed.data, viewer);
    return result ?? { ok: true, message: "Saved." };
  };
}

export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.").max(80);
export const status = z.enum(["draft", "published", "archived"]);
export const uuid = z.uuid();
export const optText = (max: number) => z.string().trim().max(max).optional().default("");
export const intFrom = (min: number, max: number) => z.coerce.number().int().min(min).max(max);
