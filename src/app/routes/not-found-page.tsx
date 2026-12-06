import { StandalonePanel } from "./standalone-panel";

export function NotFoundPage() {
  return (
    <StandalonePanel eyebrow="404" title="Page not found">
      The requested route does not exist.
    </StandalonePanel>
  );
}
