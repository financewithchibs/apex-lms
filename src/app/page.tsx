import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-6 px-5 py-16">
      <p className="text-sm font-semibold tracking-[1.5px] text-gold-dark">CA ZAMBIA</p>
      <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">
        Pass your CA Zambia papers with structured, exam-focused lessons.
      </h1>
      <div className="flex flex-wrap gap-3">
        <Link href="/courses" className="rounded-lg bg-navy px-6 py-3.5 font-bold text-white hover:bg-navy-700">
          Browse courses
        </Link>
        <Link href="/register" className="rounded-lg px-6 py-3.5 font-bold text-navy ring-1 ring-navy hover:bg-white">
          Create a free account
        </Link>
      </div>
    </main>
  );
}
