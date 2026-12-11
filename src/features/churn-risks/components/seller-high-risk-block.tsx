import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import { useId, useLayoutEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { Link } from "react-router-dom";

import { buttonClassName } from "@/shared/components/button-styles";
import { glass } from "@/shared/components/record-styles";
import {
  Alert,
  Button,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { customerRecordPath } from "@/shared/lib/customer-record-path";

import {
  bandView,
  calculatedText,
  expandLabel,
  highRiskBlockState,
  HIGH_RISK_PREVIEW_SIZE,
  previewItems,
} from "../lib/churn-risk-view";
import type { BandAnswer } from "../lib/churn-risk-view";
import { churnRiskListQueryOptions } from "../queries/churn-risk-queries";
import type { ChurnRiskItem } from "../types/churn-risk";

const answerOf = (query: UseQueryResult<ChurnRiskItem[]>): BandAnswer =>
  query.isError ? "error" : (query.data ?? "pending");

/**
 * The seller's high-risk customers at the top of the home screen (US-028).
 * The API answers only the seller's portfolio (RN-08). An empty high band
 * asks the medium and then the low band, to tell "no high risk" from "no
 * calculation", which hides the block (F28 decision of 2026-12-09).
 */
export function SellerHighRiskBlock({
  sessionKey,
}: {
  /** The current session; listings are cached per session (RN-08). */
  sessionKey: string;
}) {
  const client = useApiClient();
  const titleId = useId();
  const [expanded, setExpanded] = useState(false);
  const firstRevealedLink = useRef<HTMLAnchorElement>(null);

  useLayoutEffect(() => {
    if (expanded) firstRevealedLink.current?.focus();
  }, [expanded]);

  const high = useQuery(
    churnRiskListQueryOptions(client, sessionKey, { band: "HIGH" }),
  );
  const medium = useQuery({
    ...churnRiskListQueryOptions(client, sessionKey, { band: "MEDIUM" }),
    enabled: high.data?.length === 0,
  });
  const low = useQuery({
    ...churnRiskListQueryOptions(client, sessionKey, { band: "LOW" }),
    enabled: high.data?.length === 0 && medium.data?.length === 0,
  });

  const state = highRiskBlockState({
    high: answerOf(high),
    medium: answerOf(medium),
    low: answerOf(low),
  });
  if (state === "loading" || state === "hidden") return null;

  const items = high.data ?? [];
  const toggle = expandLabel(items.length, expanded);
  const retry = () => {
    for (const query of [high, medium, low])
      if (query.isError) void query.refetch();
  };

  return (
    <section aria-labelledby={titleId} className="min-w-0">
      <Card>
        <div className="grid min-w-0 gap-3">
          <h2 id={titleId} className="font-heading text-lg font-semibold">
            Seus clientes em risco alto
          </h2>
          {state === "error" ? (
            <div className="grid justify-items-start gap-3">
              <Alert>Não foi possível carregar os clientes em risco.</Alert>
              <Button variant="secondary" onClick={retry}>
                Tentar de novo
              </Button>
            </div>
          ) : state === "empty" ? (
            <p className="text-text-secondary">
              Nenhum cliente da sua carteira está em risco alto.
            </p>
          ) : (
            <>
              <ul className="grid min-w-0 gap-2">
                {previewItems(items, expanded).map((item, index) => (
                  <li key={item.customerCode} className="min-w-0">
                    <HighRiskCustomerLink
                      item={item}
                      linkRef={
                        index === HIGH_RISK_PREVIEW_SIZE
                          ? firstRevealedLink
                          : undefined
                      }
                    />
                  </li>
                ))}
              </ul>
              {toggle && (
                <button
                  type="button"
                  aria-expanded={expanded}
                  className={`${buttonClassName("secondary")} justify-self-start`}
                  onClick={() => setExpanded((open) => !open)}
                >
                  {toggle}
                </button>
              )}
            </>
          )}
        </div>
      </Card>
    </section>
  );
}

/** One customer at high risk, opening its record. */
function HighRiskCustomerLink({
  item,
  linkRef,
}: {
  item: ChurnRiskItem;
  linkRef?: Ref<HTMLAnchorElement>;
}) {
  return (
    <Link
      ref={linkRef}
      to={customerRecordPath(item.customerCode)}
      className={`rounded-card-compact border-control-border hover:border-primary/35 duration-hover ease-standard grid min-h-11 min-w-0 gap-1 border p-3 transition-colors ${glass}`}
    >
      {/* Name and code wrap in the first column; the badge keeps its own
          column at the end, so its place never depends on the name's length. */}
      <span className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-3">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-heading font-semibold wrap-anywhere">
            {item.customerName}
          </span>
          <span className="text-text-secondary text-sm wrap-anywhere">
            {item.customerCode}
          </span>
        </span>
        <span className="self-start justify-self-end">
          <StatusBadge {...bandView(item.band)} />
        </span>
      </span>
      <span className="wrap-anywhere">{item.mainReason}</span>
      <span className="text-text-secondary text-sm">
        {calculatedText(item.calculatedAt)}
      </span>
    </Link>
  );
}
