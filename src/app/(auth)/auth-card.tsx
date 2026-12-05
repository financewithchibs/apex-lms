export function AuthCard({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        {intro && <div className="text-base text-slate">{intro}</div>}
      </div>
      <div className="rounded-2xl border border-line bg-white p-6 shadow-sm">{children}</div>
    </main>
  );
}
