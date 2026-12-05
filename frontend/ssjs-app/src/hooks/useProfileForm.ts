"use client";

import { useCallback, useState } from "react";
import { useFormValidation } from "@/hooks/useFormValidation";
import { getErrorMessage } from "@/lib/errors";
import { normalizeProfile, validateProfileFields } from "@/lib/profile-form";
import { validateDocuments, validatePhoto } from "@/lib/upload-rules";
import { userService, type UploadResponse } from "@/services/user.service";
import type { ProfilePayload, UploadType, UserAddress } from "@/types/user";

type TextField = "fullName" | "email" | "dateOfBirth" | "gender";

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
) {
  const [form, setForm] = useState(initialValues);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingDocuments, setUploadingDocuments] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const validation = useFormValidation(form, validateProfileFields);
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

  const resetFields = useCallback(() => {
    resetValidation();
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

  const uploadPhoto = useCallback(async (file?: File) => {
    if (!file) return;

    setError("");
    const problem = validatePhoto(file);
    if (problem) return setError(problem);

    setUploadingPhoto(true);
    try {
      const result = await uploadFile(file, "photo");
      setForm((current) => ({ ...current, profilePhoto: result.fileUrl }));
    } catch (uploadError) {
      setError(getErrorMessage(uploadError, "Photo upload failed."));
    } finally {
      setUploadingPhoto(false);
    }
  }, [uploadFile]);

  const removePhoto = useCallback(() => {
    setForm((current) => ({ ...current, profilePhoto: "" }));
  }, []);

  const uploadDocuments = useCallback(async (fileList: FileList | null) => {
    if (!fileList?.length) return;

    const files = Array.from(fileList);
    setError("");
    const problem = validateDocuments(files);
    if (problem) return setError(problem);

    setUploadingDocuments(true);
    try {
      const results = await Promise.all(
        files.map((file) => uploadFile(file, "document")),
      );
      const urls = results.map((result) => result.fileUrl);
      setForm((current) => ({
        ...current,
        documents: [...current.documents, ...urls],
      }));
    } catch (uploadError) {
      setError(getErrorMessage(uploadError, "Document upload failed."));
    } finally {
      setUploadingDocuments(false);
    }
  }, [uploadFile]);

  const removeDocument = useCallback((index: number) => {
    setForm((current) => ({
      ...current,
      documents: current.documents.filter((_, i) => i !== index),
    }));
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
      try {
        await save(normalizeProfile(form));
        return true;
      } catch (saveError) {
        setError(getErrorMessage(saveError, "Unable to save your profile."));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [form],
  );

  return {
    form,
    validation,
    error,
    success,
    setSuccess,
    saving,
    uploadingPhoto,
    uploadingDocuments,
    busy: saving || uploadingPhoto || uploadingDocuments,
    setField,
    setAddressField,
    resetFields,
    resetAll,
    uploadPhoto,
    removePhoto,
    uploadDocuments,
    removeDocument,
    submit,
  };
}
