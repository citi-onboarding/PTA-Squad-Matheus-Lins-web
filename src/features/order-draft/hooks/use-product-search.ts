import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { productSearchQueryOptions } from "../queries/order-queries";

const SEARCH_DELAY_MS = 300;

/**
 * Active product search for the order (US-005, RN-04). The term is sent after a
 * short pause, and only results of the text typed now are exposed, never those
 * of an earlier text during the pause (design D5).
 */
export function useProductSearch(client: ApiClient, sessionKey: string) {
  const queryClient = useQueryClient();
  /** An Enter waiting for its results; more Enter presses are ignored. */
  const enterWaiting = useRef(false);
  /** The text in the field now, read when a waiting Enter gets its results. */
  const latestText = useRef("");
  /** False once the screen closes, so a waiting Enter never adds afterwards. */
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const typed = text.trim();
  useEffect(() => {
    const timer = setTimeout(() => setTerm(typed), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed]);
  const results = useQuery(productSearchQueryOptions(client, sessionKey, term));
  const current = typed !== "" && term === typed;

  function changeText(next: string) {
    latestText.current = next;
    setText(next);
  }

  return {
    text,
    changeText,
    clear() {
      changeText("");
      setTerm("");
    },
    products: current ? results.data : undefined,
    searching: typed !== "" && (!current || results.isPending),
    failed: current && results.isError,
    /**
     * Enter: `add` the first result. Before the results of the typed text
     * arrive, search it now (skipping the pause) and add its first result,
     * unless the seller changed the text or left the screen meanwhile.
     */
    addFirst(add: (productCode: string) => void) {
      const first = current ? results.data?.[0] : undefined;
      if (first) {
        add(first.code);
        return;
      }
      if (typed === "" || (current && !results.isPending)) return;
      if (enterWaiting.current) return;
      enterWaiting.current = true;
      const enterText = typed;
      setTerm(typed);
      queryClient
        .fetchQuery(productSearchQueryOptions(client, sessionKey, typed))
        .then((found) => {
          if (
            mounted.current &&
            found[0] &&
            latestText.current.trim() === enterText
          )
            add(found[0].code);
        })
        // The failure is shown by the search itself.
        .catch(() => undefined)
        .finally(() => {
          enterWaiting.current = false;
        });
    },
  };
}
