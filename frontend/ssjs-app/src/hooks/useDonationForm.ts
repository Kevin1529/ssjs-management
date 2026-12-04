"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  amountErrorKey,
  calculateTotal,
  EMPTY_DONATION_FORM,
  normalizeDonorMobile,
  normalizeUtr,
  parseAmount,
  validateDonationForm,
  validateReceiptFile,
  type DonationFormErrors,
  type DonationFormValues,
} from "@/lib/donation-form";
import { getErrorMessage } from "@/lib/errors";
import { donationService } from "@/services/donation.service";
import type { CreateDonationResponse, DonationConfig } from "@/types/donation";

type TextField =
  | "fullName"
  | "email"
  | "mobileNumber"
  | "address"
  | "utrNumber"
  | "otherDescription";

/** State, live total, validation and the two-step submit (upload receipt, then create). */
export function useDonationForm() {
  const [config, setConfig] = useState<DonationConfig | null>(null);
  const [configError, setConfigError] = useState("");
  const [configLoading, setConfigLoading] = useState(true);
  const [configReload, setConfigReload] = useState(0);

  const [values, setValues] = useState<DonationFormValues>(EMPTY_DONATION_FORM);
  const [showErrors, setShowErrors] = useState(false);
  const [receiptError, setReceiptError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<CreateDonationResponse | null>(null);

  // A receipt already uploaded for this exact file: lets a retry (e.g. after a
  // duplicate-UTR error) skip a second upload.
  const uploaded = useRef<{ file: File; receiptId: string } | null>(null);

  useEffect(() => {
    let active = true;

    donationService
      .getConfig()
      .then((response) => active && setConfig(response.config))
      .catch((error) => {
        if (active) setConfigError(getErrorMessage(error, "Unable to load donation details."));
      })
      .finally(() => active && setConfigLoading(false));

    return () => {
      active = false;
    };
  }, [configReload]);

  const total = useMemo(() => calculateTotal(values), [values]);
  const errors: DonationFormErrors = useMemo(
    () => (config ? validateDonationForm(values, config) : {}),
    [values, config],
  );

  const setText = useCallback((field: TextField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  }, []);

  const toggleCategory = useCallback((code: string) => {
    setValues((current) => ({
      ...current,
      selected: current.selected.includes(code)
        ? current.selected.filter((item) => item !== code)
        : [...current.selected, code],
    }));
  }, []);

  /** Keeps only digits, so "₹1,000" or "5e2" can never reach the total. */
  const setAmount = useCallback((code: string, raw: string) => {
    setValues((current) => ({
      ...current,
      amounts: { ...current.amounts, [code]: raw.replace(/\D/g, "").slice(0, 9) },
    }));
  }, []);

  const setReceipt = useCallback((file: File | null) => {
    if (!file) return;

    const problem = validateReceiptFile(file);
    setReceiptError(problem ?? "");
    setValues((current) => ({ ...current, receipt: problem ? null : file }));
  }, []);

  /** True when every amount is valid, so the payment section can show an exact total. */
  const amountsReady = useMemo(
    () =>
      Boolean(config) &&
      values.selected.length > 0 &&
      values.selected.every((code) => {
        const amount = parseAmount(values.amounts[code]);
        return amount !== null && !errors[amountErrorKey(code)];
      }),
    [config, values, errors],
  );

  const submit = useCallback(async () => {
    if (!config || submitting) return;

    setShowErrors(true);
    setSubmitError("");
    if (Object.keys(errors).length > 0 || !values.receipt) return;

    setSubmitting(true);
    try {
      const file = values.receipt;
      let receiptId = uploaded.current?.file === file ? uploaded.current.receiptId : "";

      if (!receiptId) {
        receiptId = (await donationService.uploadReceipt(file)).receiptId;
        uploaded.current = { file, receiptId };
      }

      const response = await donationService.create({
        fullName: values.fullName.trim().replace(/\s+/g, " "),
        email: values.email.trim(),
        mobileNumber: normalizeDonorMobile(values.mobileNumber),
        address: values.address.trim(),
        categories: values.selected.map((code) => {
          const category = config.categories.find((item) => item.code === code);
          return {
            code,
            amount: parseAmount(values.amounts[code]) ?? 0,
            ...(category?.requiresDescription
              ? { otherDescription: values.otherDescription.trim().replace(/\s+/g, " ") }
              : {}),
          };
        }),
        utrNumber: normalizeUtr(values.utrNumber),
        receiptId,
      });

      setResult(response);
    } catch (error) {
      const message = getErrorMessage(error, "Unable to submit your donation. Please try again.");
      // The server no longer accepts this upload: upload again on the next attempt.
      if (/receipt/i.test(message)) uploaded.current = null;
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  }, [config, errors, submitting, values]);

  return {
    config,
    configError,
    configLoading,
    reloadConfig: () => {
      setConfigLoading(true);
      setConfigError("");
      setConfigReload((key) => key + 1);
    },
    values,
    errors,
    showErrors,
    receiptError,
    total,
    amountsReady,
    setText,
    toggleCategory,
    setAmount,
    setReceipt,
    submit,
    submitting,
    submitError,
    result,
  };
}
