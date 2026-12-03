"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuthErrorHandler } from "@/hooks/useAuthErrorHandler";
import { ADMIN_LOGIN_PATH } from "@/lib/auth-routes";
import { getErrorMessage } from "@/lib/errors";
import { donationService } from "@/services/donation.service";
import type { ManagedDonationCategory } from "@/types/donation";

export interface CategoryNotice {
  tone: "success" | "error";
  text: string;
}

/** Lists, adds, renames and removes donation categories. */
export function useDonationCategories() {
  const handleError = useAuthErrorHandler(ADMIN_LOGIN_PATH);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<CategoryNotice | null>(null);
  const [busyId, setBusyId] = useState("");

  const [categories, setCategories] = useState<ManagedDonationCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    donationService
      .listCategories()
      .then((response) => {
        if (!active) return;
        setCategories(response.categories || []);
        setLoadError("");
      })
      .catch((error) => {
        const message = handleError(error, "Unable to load donation categories.");
        if (active && message) setLoadError(message);
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [reloadKey, handleError]);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);
  const refresh = useCallback(() => {
    setLoadError("");
    refetch();
  }, [refetch]);

  /** Runs a change, then reloads the list. Resolves true on success. */
  const run = useCallback(
    async (id: string, task: () => Promise<{ message: string }>, fallback: string) => {
      setBusyId(id);
      setNotice(null);
      try {
        const response = await task();
        setNotice({ tone: "success", text: response.message });
        refetch();
        return true;
      } catch (error) {
        const message = handleError(error, fallback);
        if (message) setNotice({ tone: "error", text: getErrorMessage(error, fallback) });
        return false;
      } finally {
        setBusyId("");
      }
    },
    [handleError, refetch],
  );

  const add = useCallback(
    (name: string, nameGu: string) =>
      run("new", () => donationService.createCategory({ name, nameGu }), "Unable to add the category."),
    [run],
  );

  const rename = useCallback(
    (category: ManagedDonationCategory, name: string, nameGu: string) =>
      run(
        category._id,
        () => donationService.updateCategory(category._id, { name, nameGu }),
        "Unable to update the category.",
      ),
    [run],
  );

  const remove = useCallback(
    (category: ManagedDonationCategory) =>
      run(category._id, () => donationService.deleteCategory(category._id), "Unable to remove the category."),
    [run],
  );

  return {
    categories,
    loading,
    fetching: loading,
    error: loadError,
    notice,
    dismissNotice: () => setNotice(null),
    busyId,
    refresh,
    add,
    rename,
    remove,
  };
}
