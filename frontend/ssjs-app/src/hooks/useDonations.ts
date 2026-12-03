"use client";

import { useCallback, useEffect, useState } from "react";
import { DONATIONS_PAGE_SIZE, EMPTY_DONATION_FILTERS } from "@/constants/donation";
import { useAuthErrorHandler } from "@/hooks/useAuthErrorHandler";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { ADMIN_LOGIN_PATH } from "@/lib/auth-routes";
import { donationService } from "@/services/donation.service";
import type { Donation, DonationFilters } from "@/types/donation";

/** Server-side filtering and pagination for the admin donation grid. */
export function useDonations() {
  const handleError = useAuthErrorHandler(ADMIN_LOGIN_PATH);

  const [filters, setFilters] = useState<DonationFilters>({ ...EMPTY_DONATION_FILTERS });
  const [page, setPage] = useState(1);

  const [donations, setDonations] = useState<Donation[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Typing in several boxes should cost one request, not one per keystroke.
  const applied = useDebouncedValue(filters);
  const appliedKey = JSON.stringify(applied);

  // Back to page 1 whenever the applied filters change.
  const [lastKey, setLastKey] = useState(appliedKey);
  if (lastKey !== appliedKey) {
    setLastKey(appliedKey);
    setPage(1);
  }

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await donationService.list({
          ...(JSON.parse(appliedKey) as DonationFilters),
          page,
          limit: DONATIONS_PAGE_SIZE,
        });
        if (!active) return;

        setDonations(response.donations || []);
        setTotalCount(response.totalCount || 0);
        setTotalPages(response.totalPages || 0);
      } catch (loadError) {
        const message = handleError(loadError, "Unable to load donations.");
        if (active && message) setError(message);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [page, appliedKey, reloadKey, handleError]);

  const setFilter = useCallback(
    <K extends keyof DonationFilters>(key: K, value: DonationFilters[K]) =>
      setFilters((current) => ({ ...current, [key]: value })),
    [],
  );
  const clearFilters = useCallback(() => setFilters({ ...EMPTY_DONATION_FILTERS }), []);
  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const hasFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY_DONATION_FILTERS);

  return {
    donations,
    totalCount,
    totalPages,
    loading,
    error,
    setError,
    filters,
    setFilter,
    clearFilters,
    hasFilters,
    page,
    setPage,
    refresh,
  };
}
