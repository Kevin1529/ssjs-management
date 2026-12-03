"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuthErrorHandler } from "@/hooks/useAuthErrorHandler";
import { ADMIN_LOGIN_PATH } from "@/lib/auth-routes";
import { donationService } from "@/services/donation.service";
import type { Donation } from "@/types/donation";

export function useDonationDetails(donationId: string) {
  const handleError = useAuthErrorHandler(ADMIN_LOGIN_PATH);
  const [donation, setDonation] = useState<Donation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await donationService.getById(donationId);
        if (active) setDonation(response.donation);
      } catch (loadError) {
        const message = handleError(loadError, "Unable to load donation details.");
        if (active && message) setError(message);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [donationId, reloadKey, handleError]);

  const reload = useCallback(async () => setReloadKey((key) => key + 1), []);

  return { donation, loading, error, setError, reload };
}
