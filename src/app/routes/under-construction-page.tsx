type UnderConstructionPageProps = {
  title: string;
};

/** Provisional role home page; its content arrives in later sprints. */
export function UnderConstructionPage({ title }: UnderConstructionPageProps) {
  return (
    <section className="rounded-card-v2 border-hairline shadow-card grid gap-2 border bg-(image:--gradient-glass) p-[clamp(20px,4vw,32px)]">
      <h1 className="font-display text-[1.75rem] leading-tight font-extrabold tracking-[-0.04em]">
        {title}
      </h1>
      <p className="text-text-secondary">Em construção</p>
    </section>
  );
}
