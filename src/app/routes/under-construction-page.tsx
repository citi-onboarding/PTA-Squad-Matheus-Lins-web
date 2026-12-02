type UnderConstructionPageProps = {
  title: string;
};

/** Provisional role home page; its content arrives in later sprints. */
export function UnderConstructionPage({ title }: UnderConstructionPageProps) {
  return (
    <section className="mx-auto max-w-xl">
      <h1 className="font-heading text-2xl font-bold tracking-tight">
        {title}
      </h1>
      <p className="text-text-secondary mt-2">Em construção</p>
    </section>
  );
}
