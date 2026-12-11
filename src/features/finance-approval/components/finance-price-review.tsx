import { useQuery } from "@tanstack/react-query";

import { PriceReviewDialog } from "@/shared/components/price-review-dialog";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import type { PriceReview } from "../hooks/use-queue-approval";
import { orderProductsQueryOptions } from "../queries/finance-queries";

/**
 * The F07 price dialog for finance (design D3): the products are named from
 * the order detail, or by code while it loads or when it cannot be read.
 */
export function FinancePriceReview({
  sessionKey,
  review,
  busy,
  onConfirm,
  onClose,
}: {
  sessionKey: string;
  review: PriceReview;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const client = useApiClient();
  const products = useQuery(
    orderProductsQueryOptions(client, sessionKey, review.orderId),
  );
  return (
    <PriceReviewDialog
      outcome={review.outcome}
      describe={(code) =>
        products.data?.items.find((item) => item.productCode === code)
          ?.description
      }
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
