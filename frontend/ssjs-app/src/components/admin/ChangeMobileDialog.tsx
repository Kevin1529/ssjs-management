"use client";

import { useEffect, useId, useState } from "react";
import { X } from "lucide-react";
import MobileNumberField from "@/components/form/MobileNumberField";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { getErrorMessage } from "@/lib/errors";
import { normalizeMobileNumber } from "@/lib/phone";
import { validateMobile } from "@/lib/validators";
import { adminService } from "@/services/admin.service";

interface ChangeMobileDialogProps {
  userId: string;
  currentNumber: string;
  onClose: () => void;
  onChanged: () => void;
}

/** Lets an admin change the number a member signs in with. */
export default function ChangeMobileDialog({
  userId,
  currentNumber,
  onClose,
  onChanged,
}: ChangeMobileDialogProps) {
  const titleId = useId();
  const [value, setValue] = useState(currentNumber);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  const validationError = validateMobile(value);
  const unchanged = normalizeMobileNumber(value) === currentNumber;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, saving]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    setServerError("");
    if (validationError) return;
    if (unchanged) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      await adminService.updateMobileNumber(userId, normalizeMobileNumber(value));
      onChanged();
      onClose();
    } catch (error) {
      setServerError(getErrorMessage(error, "Could not update the mobile number."));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        noValidate
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 id={titleId} className="text-lg font-semibold text-brand">
            Change mobile number
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
            className="rounded-lg p-2 hover:bg-gray-100"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-2 text-sm text-gray-500">
          The member will sign in with the new number. The old number will no longer log in to this
          account.
        </p>

        {serverError && <Alert className="mt-4">{serverError}</Alert>}

        <MobileNumberField
          className="mt-5"
          label="New mobile number"
          required
          value={value}
          onValueChange={setValue}
          onBlur={() => setTouched(true)}
          error={touched ? validationError : undefined}
        />

        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" type="button" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save number"}
          </Button>
        </div>
      </form>
    </div>
  );
}
