export default function PageHead({ title, crumbs, actions }: { title: string; crumbs?: string[]; actions?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-end justify-between gap-3 border-b border-line bg-paper/90 px-8 pt-6 pb-4 backdrop-blur">
      <div>
        {crumbs && <p className="text-xs text-ink/45">{crumbs.join(" › ")}</p>}
        <h1 className="text-xl font-semibold">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
