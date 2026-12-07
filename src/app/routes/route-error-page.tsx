import { useEffect } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";

import { reportError } from "@/shared/lib/report-error";

import { StandalonePanel } from "./standalone-panel";

export function RouteErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : "An unexpected routing error occurred.";

  useEffect(() => {
    void reportError(error, { boundary: "router" });
  }, [error]);

  return (
    <StandalonePanel title="Something went wrong">{message}</StandalonePanel>
  );
}
