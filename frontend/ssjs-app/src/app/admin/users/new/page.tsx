"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, UserPlus } from "lucide-react";
import MobileNumberField from "@/components/form/MobileNumberField";
import FormSection from "@/components/form/FormSection";
import ProfileForm from "@/components/profile/ProfileForm";
import ProfileFormShell from "@/components/profile/ProfileFormShell";
import { useFormValidation } from "@/hooks/useFormValidation";
import { compact, validateMobile, type FieldErrors } from "@/lib/validators";
import { adminService } from "@/services/admin.service";
import { DEFAULT_COUNTRY_CODE, normalizeMobileNumber } from "@/lib/phone";
import { EMPTY_PROFILE_FORM } from "@/lib/profile-form";
import type { ProfilePayload } from "@/types/user";

const validateSignIn = ({ mobileNumber }: { mobileNumber: string }): FieldErrors<"mobileNumber"> =>
  compact({ mobileNumber: validateMobile(mobileNumber) });

const MEMBERS_PATH = "/admin/users";
const SUCCESS_REDIRECT_DELAY_MS = 1500;

// Module-level so the upload handler keeps a stable identity across renders.
const uploadAsAdmin = adminService.uploadFile;

export default function AddMemberPage() {
  const router = useRouter();
  const [mobileNumber, setMobileNumber] = useState(DEFAULT_COUNTRY_CODE);

  const signInValues = useMemo(() => ({ mobileNumber }), [mobileNumber]);
  const signIn = useFormValidation(signInValues, validateSignIn);

  // Clear the sign-in field and its errors when leaving the page (the page's
  // state can outlive navigation).
  const resetSignIn = signIn.reset;
  useEffect(
    () => () => {
      setMobileNumber(DEFAULT_COUNTRY_CODE);
      resetSignIn();
    },
    [resetSignIn],
  );

  const addMember = async (payload: ProfilePayload) => {
    const member = await adminService.createMember({
      ...payload,
      mobileNumber: normalizeMobileNumber(mobileNumber),
    });
    setMobileNumber(DEFAULT_COUNTRY_CODE);
    signIn.reset();
    return member;
  };

  return (
    <ProfileFormShell
      above={
        <Link
          href={MEMBERS_PATH}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-brand hover:underline"
        >
          <ArrowLeft size={17} aria-hidden="true" /> Back to member directory
        </Link>
      }
      hero={
        <>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
              <UserPlus size={21} aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs tracking-[0.2em] text-brand-light">SSJMM ADMINISTRATION</p>
              <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">Add a member</h1>
            </div>
          </div>
          <p className="mt-4 text-sm text-white/70">
            Members added here are approved immediately and receive a membership ID.
          </p>
        </>
      }
    >
      <ProfileForm
        variant="add"
        initialValues={EMPTY_PROFILE_FORM}
        uploadFile={uploadAsAdmin}
        onSubmit={addMember}
        leadingSection={
          <FormSection title="Sign-in details">
            <MobileNumberField
              required
              {...signIn.field("mobileNumber")}
              value={mobileNumber}
              onChange={(event) => setMobileNumber(event.target.value)}
              hint="The member signs in with this number using a one-time password."
              inputClassName=""
            />
          </FormSection>
        }
        validateExtra={signIn.check}
        successMessage="Member added successfully. Redirecting to the member directory..."
        successDelayMs={SUCCESS_REDIRECT_DELAY_MS}
        onSuccess={() => router.push(MEMBERS_PATH)}
        cancelHref={MEMBERS_PATH}
      />
    </ProfileFormShell>
  );
}
