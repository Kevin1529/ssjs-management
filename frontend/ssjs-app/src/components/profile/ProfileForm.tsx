"use client";

import { useRef } from "react";
import { ArrowRight, Save, UserPlus } from "lucide-react";
import AddressFields from "@/components/form/AddressFields";
import DocumentsUploadField from "@/components/form/DocumentsUploadField";
import FormSection from "@/components/form/FormSection";
import PersonalInfoFields from "@/components/form/PersonalInfoFields";
import PhotoUploadField from "@/components/form/PhotoUploadField";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import { useProfileForm, type UploadFile } from "@/hooks/useProfileForm";
import { validateProfileFields, validateProfileFieldsOnEdit } from "@/lib/profile-form";
import type { ProfilePayload } from "@/types/user";

interface ProfileFormProps {
  initialValues: ProfilePayload;
  /**
   * "create" submits for approval; "edit" updates an approved profile;
   * "add" is an admin adding an already-approved member.
   */
  variant: "create" | "edit" | "add";
  onSubmit: (payload: ProfilePayload) => Promise<unknown>;
  successMessage?: string;
  /** Runs after a successful save, once `successDelayMs` has passed. */
  onSuccess?: () => void;
  successDelayMs?: number;
  cancelHref?: string;
  /** Replaces the member upload endpoint (the admin form uploads as the admin). */
  uploadFile?: UploadFile;
  /** Section shown above the personal information, for fields this form does not own. */
  leadingSection?: React.ReactNode;
  /**
   * Validates `leadingSection` fields (and shows their errors). Return false to
   * block saving; it receives the form so it can focus its first invalid field.
   */
  validateExtra?: (form: HTMLFormElement) => boolean;
}

/** Labels for the variants that render a Cancel + Save row. */
const ACTION_COPY = {
  edit: { label: "Save changes", loading: "Saving changes...", icon: <Save size={17} /> },
  add: { label: "Add member", loading: "Adding member...", icon: <UserPlus size={17} /> },
} as const;

const Divider = () => <hr className="border-line-soft" />;

export default function ProfileForm({
  initialValues,
  variant,
  onSubmit,
  successMessage,
  onSuccess,
  successDelayMs = 0,
  cancelHref,
  uploadFile,
  leadingSection,
  validateExtra,
}: ProfileFormProps) {
  const profile = useProfileForm(
    initialValues,
    uploadFile,
    variant === "edit" ? validateProfileFieldsOnEdit : validateProfileFields,
  );
  // Locked once a number exists on record (editing, or re-submitting after a rejection).
  const oldMembershipLocked =
    variant === "edit" || (variant === "create" && initialValues.oldMembershipNumber.trim() !== "");
  const { form, validation } = profile;
  const showSummary = validation.submitted && !validation.isValid && !profile.error;
  const redirectTimer = useRef<number | undefined>(undefined);
  const action = variant === "create" ? null : ACTION_COPY[variant];

  // Unsaved input never survives leaving the page. Next can keep a hidden
  // page's state alive, so this runs on leave, not only on unmount.
  useResetOnLeave(() => {
    window.clearTimeout(redirectTimer.current);
    profile.resetAll();
  });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formElement = event.currentTarget;
    const extraValid = validateExtra ? validateExtra(formElement) : true;
    const fieldsValid = profile.validation.check(formElement);
    if (!extraValid || !fieldsValid) return;

    const saved = await profile.submit(onSubmit);
    if (!saved) return;

    if (variant === "add") profile.resetFields();
    if (successMessage) profile.setSuccess(successMessage);
    if (onSuccess) {
      redirectTimer.current = window.setTimeout(() => {
        if (variant === "add") profile.setSuccess("");
        onSuccess();
      }, successDelayMs);
    }
  };

  // Flex + inline gap: section spacing never depends on generated CSS.
  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="p-6 sm:p-10"
      style={{ display: "flex", flexDirection: "column", gap: 40 }}
    >
      {leadingSection && (
        <>
          {leadingSection}
          <Divider />
        </>
      )}

      <FormSection title="Personal information">
        <PersonalInfoFields
          values={form}
          oldMembershipLocked={oldMembershipLocked}
          onChange={{ text: profile.setField, gender: (value) => profile.setField("gender", value) }}
          errors={{
            oldMembershipNumber: validation.errorFor("oldMembershipNumber"),
            fullName: validation.errorFor("fullName"),
            email: validation.errorFor("email"),
            dateOfBirth: validation.errorFor("dateOfBirth"),
            gender: validation.errorFor("gender"),
          }}
          onBlurField={validation.touch}
        />
      </FormSection>

      <Divider />

      <FormSection title="Residential address">
        <AddressFields
          values={form.address}
          onChange={profile.setAddressField}
          errors={{
            addressLine: validation.errorFor("addressLine"),
            city: validation.errorFor("city"),
            state: validation.errorFor("state"),
            country: validation.errorFor("country"),
            pincode: validation.errorFor("pincode"),
          }}
          onBlurField={validation.touch}
        />
      </FormSection>

      <Divider />

      <FormSection title="Profile photo">
        <PhotoUploadField
          photoUrl={form.profilePhoto}
          pendingPreviewUrl={profile.pendingPhoto?.previewUrl}
          uploading={profile.uploading}
          onSelect={profile.selectPhoto}
          onRemove={profile.removePhoto}
        />
      </FormSection>

      <Divider />

      <section>
        <DocumentsUploadField
          documents={form.documents}
          pendingDocuments={profile.pendingDocuments}
          uploading={profile.uploading}
          onSelect={profile.selectDocuments}
          onRemove={profile.removeDocument}
          onRemovePending={profile.removePendingDocument}
        />
      </section>

      {showSummary && (
        <Alert>Please fix the highlighted fields before continuing.</Alert>
      )}
      {profile.error && <Alert>{profile.error}</Alert>}
      {profile.success && <Alert tone="success">{profile.success}</Alert>}

      {!action ? (
        <>
          <Button
            type="submit"
            size="lg"
            fullWidth
            loading={profile.saving}
            loadingText="Submitting profile..."
            disabled={profile.busy || Boolean(profile.success)}
            iconAfter={<ArrowRight size={18} />}
          >
            Submit for approval
          </Button>
          <p className="text-center text-xs text-gray-400">
            Please review your details before submitting.
          </p>
        </>
      ) : (
        <div className="flex flex-col-reverse gap-3 border-t border-line-soft pt-6 sm:flex-row sm:justify-end">
          {cancelHref && (
            <ButtonLink href={cancelHref} variant="secondary" className="px-6 font-semibold">
              Cancel
            </ButtonLink>
          )}
          <Button
            type="submit"
            loading={profile.saving}
            loadingText={action.loading}
            disabled={profile.busy || Boolean(profile.success)}
            icon={action.icon}
            className="px-6 font-semibold"
          >
            {action.label}
          </Button>
        </div>
      )}
    </form>
  );
}
