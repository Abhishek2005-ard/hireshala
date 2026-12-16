import { useState, useEffect } from "react";
import { useParams, useLocation } from "react-router-dom";
import { buildOpportunityObject, isDeadlineExpired } from "../utils/helper/opportunityFormatter";
import { subscribeLiveSync } from "../utils/opportunityEvents";

/**
 * Reusable hook to fetch, parse, and format public opportunity details (Jobs, Internships).
 * Handles:
 * - Route slug/id resolution
 * - Asynchronous API fetching with unmount cancellation
 * - Published status and deadline expiration checks
 * - Real-time removal updates and history state fallback while loading
 */
export function useOpportunityDetails({ type = "internship", fetchFn }) {
  const { slug, id } = useParams();
  const location = useLocation();
  const activeSlug = slug || id;

  const [data, setData] = useState(null);
  const [resolvedSlug, setResolvedSlug] = useState(null);

  useEffect(() => {
    if (!activeSlug) return undefined;

    let isMounted = true;
    let resolvedOpportunityId = "";

    const loadDetails = () => {
      fetchFn(activeSlug)
        .then((res) => {
          if (!isMounted) return;
          const item =
            res?.data?.data?.data ||
            res?.data?.data?.job ||
            res?.data?.data?.internship ||
            res?.data?.data ||
            res?.data;

          if (
            res?.success &&
            item &&
            (item._id || item.title) &&
            !(item.status && item.status !== "PUBLISHED") &&
            !isDeadlineExpired(item)
          ) {
            resolvedOpportunityId = String(item._id || item.id || "");
            setData(buildOpportunityObject(item, activeSlug, type));
          } else {
            setData(null);
          }
        })
        .catch(() => {
          if (isMounted) setData(null);
        })
        .finally(() => {
          if (isMounted) {
            setResolvedSlug(activeSlug);
          }
        });
    };

    loadDetails();

    const unsubscribeSync = subscribeLiveSync({
      onRefresh: () => {
        if (isMounted) loadDetails();
      },
      onOpportunityChange: ({ id: changedId, status } = {}) => {
        if (!isMounted || !changedId) return;
        const targetId = String(changedId);
        if (targetId !== String(activeSlug) && targetId !== resolvedOpportunityId) return;

        const normalized = String(status || "DELETED").trim().toUpperCase();
        if (normalized === "DELETED" || normalized === "REJECTED") {
          setData(null);
          setResolvedSlug(activeSlug);
          return;
        }
        loadDetails();
      },
    });

    return () => {
      isMounted = false;
      unsubscribeSync();
    };
  }, [activeSlug, type, fetchFn]);

  const hasResolved = !activeSlug || resolvedSlug === activeSlug;
  const isLoading = !hasResolved;
  const matchedData = data && String(data.slug || data.id || activeSlug) === String(activeSlug) ? data : null;
  const stateFallback = hasResolved
    ? null
    : location.state?.opportunity || (type === "job" ? location.state?.jobData : undefined);
  const rawData = matchedData || stateFallback;
  const opportunity = rawData && !isDeadlineExpired(rawData) ? rawData : null;

  return { opportunity, isLoading, slug: activeSlug };
}

export default useOpportunityDetails;

