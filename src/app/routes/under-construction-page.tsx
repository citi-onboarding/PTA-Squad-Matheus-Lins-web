import { Card } from "@/shared/components/workspace-records";

type UnderConstructionPageProps = {
  title: string;
};

/** Provisional role home page; its content arrives in later sprints. */
export function UnderConstructionPage({ title }: UnderConstructionPageProps) {
  return (
    <Card>
      <h1 className="font-display text-[1.75rem] leading-tight font-extrabold tracking-[-0.04em]">
        {title}
      </h1>
      <p className="text-text-secondary mt-2">Em construção</p>
    </Card>
  );
}
