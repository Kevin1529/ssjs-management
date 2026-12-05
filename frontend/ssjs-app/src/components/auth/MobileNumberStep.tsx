"use client";

import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import MobileNumberField from "@/components/form/MobileNumberField";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { useFormValidation } from "@/hooks/useFormValidation";
import { compact, validateMobile, type FieldErrors } from "@/lib/validators";

type Values = { mobileNumber: string };

const validate = ({ mobileNumber }: Values): FieldErrors<"mobileNumber"> =>
  compact({ mobileNumber: validateMobile(mobileNumber) });

interface MobileNumberStepProps {
  mobileNumber: string;
  onMobileNumberChange: (value: string) => void;
  onSubmit: () => void;
  loading: boolean;
  error: string;
}

export default function MobileNumberStep({
  mobileNumber,
  onMobileNumberChange,
  onSubmit,
  loading,
  error,
}: MobileNumberStepProps) {
  const values = useMemo(() => ({ mobileNumber }), [mobileNumber]);
  const validation = useFormValidation(values, validate);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (validation.check(event.currentTarget)) onSubmit();
      }}
      className="space-y-5"
    >
      <MobileNumberField
        required
        {...validation.field("mobileNumber")}
        value={mobileNumber}
        onChange={(event) => onMobileNumberChange(event.target.value)}
      />

      {error && <Alert plain>{error}</Alert>}

      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={loading}
        loadingText="Sending code..."
        iconAfter={<ArrowRight size={18} />}
      >
        Continue with OTP
      </Button>
    </form>
  );
}
