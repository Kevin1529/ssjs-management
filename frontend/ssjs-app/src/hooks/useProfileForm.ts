"use client";

import { useCallback, useState } from "react";
import { useFormValidation } from "@/hooks/useFormValidation";
import { getErrorMessage } from "@/lib/errors";
import { normalizeProfile, validateProfileFields, type ProfileFieldKey } from "@/lib/profile-form";
import { validateDocuments, validatePhoto } from "@/lib/upload-rules";
import { userService, type UploadResponse } from "@/services/user.service";
import type { FieldErrors } from "@/lib/validators";
import type { ProfilePayload, UploadType, UserAddress } from "@/types/user";

/** A file the user picked but has not submitted yet, with a local preview URL. */
export interface PendingFile {
  file: File;
  previewUrl: string;
}

const toPending = (file: File): PendingFile => ({ file, previewUrl: URL.createObjectURL(file) });
const releasePending = (item?: PendingFile | null) => {
  if (item) URL.revokeObjectURL(item.previewUrl);
};

type TextField = "fullName" | "email" | "dateOfBirth" | "gender" | "oldMembershipNumber";

/** Uploads one file and resolves with its URL. Differs between member and admin sessions. */
export type UploadFile = (file: File, type: UploadType) => Promise<UploadResponse>;

/**
 * State, uploads and submission for the create/edit/add profile forms.
 * `uploadFile` defaults to the signed-in member's upload endpoint; it must be
 * a stable reference (module-level function), as it is a hook dependency.
 */
export function useProfileForm(
  initialValues: ProfilePayload,
  uploadFile: UploadFile = userService.uploadFile,
  /** Stable reference. Defaults to the "creating a profile" rules. */
  validate: (form: ProfilePayload) => FieldErrors<ProfileFieldKey> = validateProfileFields,
) {
  const [form, setForm] = useState(initialValues);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const validation = useFormValidation(form, validate);
  const resetValidation = validation.reset;

  const setField = useCallback(
    <K extends TextField>(field: K, value: ProfilePayload[K]) => {
      setForm((current) => ({ ...current, [field]: value }));
    },
    [],
  );

  const setAddressField = useCallback(
    (field: keyof UserAddress, value: string) => {
      setForm((current) => ({
        ...current,
        address: { ...current.address, [field]: value },
      }));
    },
    [],
  );

  // Chosen files wait here and are uploaded only when the form is submitted.
  const [pendingPhoto, setPendingPhoto] = useState<PendingFile | null>(null);
  const [pendingDocuments, setPendingDocuments] = useState<PendingFile[]>([]);

  const resetFields = useCallback(() => {
    resetValidation();
    setPendingPhoto((current) => (releasePending(current), null));
    setPendingDocuments((current) => (current.forEach(releasePending), []));
    setForm({
      ...initialValues,
      address: { ...initialValues.address },
      documents: [...initialValues.documents],
    });
  }, [initialValues, resetValidation]);

  /** Back to a pristine form: values, validation state, and any messages. */
  const resetAll = useCallback(() => {
    resetFields();
    setError("");
    setSuccess("");
  }, [resetFields]);

  const selectPhoto = useCallback((file?: File) => {
    if (!file) return;

    setError("");
    const problem = validatePhoto(file);
    if (problem) return setError(problem);

    setPendingPhoto((current) => {
      releasePending(current);
      return toPending(file);
    });
  }, []);

  const removePhoto = useCallback(() => {
    setPendingPhoto((current) => (releasePending(current), null));
    setForm((current) => ({ ...current, profilePhoto: "" }));
  }, []);

  const selectDocuments = useCallback((fileList: FileList | null) => {
    if (!fileList?.length) return;

    const files = Array.from(fileList);
    setError("");
    const problem = validateDocuments(files);
    if (problem) return setError(problem);

    setPendingDocuments((current) => [...current, ...files.map(toPending)]);
  }, []);

  const removeDocument = useCallback((index: number) => {
    setForm((current) => ({
      ...current,
      documents: current.documents.filter((_, i) => i !== index),
    }));
  }, []);

  const removePendingDocument = useCallback((index: number) => {
    setPendingDocuments((current) => {
      releasePending(current[index]);
      return current.filter((_, i) => i !== index);
    });
  }, []);

  /**
   * Runs `save` with the normalised form. Resolves true when it succeeded.
   * Field validation happens before this, via `validation.check`.
   */
  const submit = useCallback(
    async (save: (payload: ProfilePayload) => Promise<unknown>) => {
      setError("");
      setSuccess("");

      setSaving(true);
      let payload = form;

      // 1. Upload whatever was chosen. Uploaded files move into the form so a
      //    retry after a failed save never uploads them twice.
      if (pendingPhoto || pendingDocuments.length > 0) {
        setUploading(true);
        try {
          const [photo, documents] = await Promise.all([
            pendingPhoto ? uploadFile(pendingPhoto.file, "photo") : null,
            Promise.all(pendingDocuments.map((item) => uploadFile(item.file, "document"))),
          ]);
          payload = {
            ...form,
            profilePhoto: photo ? photo.fileUrl : form.profilePhoto,
            documents: [...form.documents, ...documents.map((result) => result.fileUrl)],
          };
          setForm(payload);
          setPendingPhoto((current) => (releasePending(current), null));
          setPendingDocuments((current) => (current.forEach(releasePending), []));
        } catch (uploadError) {
          setError(getErrorMessage(uploadError, "File upload failed. Please try again."));
          setUploading(false);
          setSaving(false);
          return false;
        }
        setUploading(false);
      }

      // 2. Save the profile.
      try {
        await save(normalizeProfile(payload));
        return true;
      } catch (saveError) {
        setError(getErrorMessage(saveError, "Unable to save your profile."));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [form, pendingPhoto, pendingDocuments, uploadFile],
  );

  return {
    form,
    validation,
    error,
    success,
    setSuccess,
    saving,
    uploading,
    busy: saving,
    pendingPhoto,
    pendingDocuments,
    setField,
    setAddressField,
    resetFields,
    resetAll,
    selectPhoto,
    removePhoto,
    selectDocuments,
    removeDocument,
    removePendingDocument,
    submit,
  };
}
