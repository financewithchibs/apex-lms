import Image from "next/image";
import Link from "next/link";
import { publicEnv } from "@/lib/env";
import { formatAccess, formatPrice } from "@/lib/catalogue";

export function thumbnailUrl(path: string | null) {
  if (!path) return null;
  return `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/thumbnails/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function CourseThumb({ path, title }: { path: string | null; title: string }) {
  const url = thumbnailUrl(path);
  return (
    <span className="relative block aspect-video w-full overflow-hidden rounded-lg bg-navy">
      {url ? (
        <Image src={url} alt="" fill sizes="(min-width: 768px) 360px, 100vw" className="object-cover" />
      ) : (
        <span className="flex h-full items-center justify-center p-4 text-center font-display text-lg font-bold text-gold-light">
          {title}
        </span>
      )}
    </span>
  );
}

type Course = {
  slug: string;
  title: string;
  summary: string;
  price_minor: number;
  currency: string;
  access_days: number | null;
  thumbnail_path: string | null;
};

export function CourseCard({ course }: { course: Course }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 transition hover:border-gold hover:shadow-md"
    >
      <CourseThumb path={course.thumbnail_path} title={course.title} />
      <span className="font-display text-lg font-bold text-navy">{course.title}</span>
      {course.summary && <span className="text-[15px] leading-relaxed text-slate">{course.summary}</span>}
      <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
        <span className="text-base font-bold text-navy">{formatPrice(course.price_minor, course.currency)}</span>
        <span className="text-slate">{formatAccess(course.access_days)}</span>
      </span>
    </Link>
  );
}
