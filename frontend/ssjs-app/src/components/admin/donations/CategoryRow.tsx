"use client";

import { useId, useState } from "react";
import { Check, Lock, Pencil, Trash2, X } from "lucide-react";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import Button from "@/components/ui/Button";
import { validateCategoryName } from "@/lib/validators";
import type { ManagedDonationCategory } from "@/types/donation";

interface CategoryRowProps {
  index: number;
  category: ManagedDonationCategory;
  busy: boolean;
  disabled: boolean;
  onRename: (name: string, nameGu: string) => Promise<boolean>;
  onRemove: () => void;
}

export default function CategoryRow({
  index,
  category,
  busy,
  disabled,
  onRename,
  onRemove,
}: CategoryRowProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [nameGu, setNameGu] = useState(category.nameGu);
  const nameErrorId = useId();
  const [showError, setShowError] = useState(false);
  const nameError = showError ? validateCategoryName(name) : undefined;
  useResetOnLeave(() => {
    setEditing(false);
    setShowError(false);
  });

  const startEdit = () => {
    setName(category.name);
    setNameGu(category.nameGu);
    setShowError(false);
    setEditing(true);
  };

  const save = async () => {
    setShowError(true);
    if (validateCategoryName(name)) return;
    if (await onRename(name, nameGu)) setEditing(false);
  };

  return (
    <li className="flex flex-col gap-3 border-b border-line-soft px-5 py-4 last:border-b-0 sm:flex-row sm:items-center">
      <span className="w-6 shrink-0 text-sm text-gray-400">{index}.</span>

      {editing ? (
        <form
          noValidate
          className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-start"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <div className="flex-1">
            <input
              aria-label="Category name in English"
              className="input"
              style={nameError ? { borderColor: "#dc2626" } : undefined}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? nameErrorId : undefined}
              value={name}
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
            {nameError && (
              <p id={nameErrorId} role="alert" className="mt-1.5 text-xs text-red-600">
                {nameError}
              </p>
            )}
          </div>
          <input
            aria-label="Category name in Gujarati"
            lang="gu"
            className="input sm:flex-1"
            value={nameGu}
            maxLength={80}
            placeholder="ગુજરાતી નામ (optional)"
            onChange={(event) => setNameGu(event.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={busy} icon={<Check size={14} />}>
              Save
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => setEditing(false)}
              icon={<X size={14} />}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-ink-strong">
              {category.name}
              {category.isSystem && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-brand-tint px-2 py-0.5 align-middle text-[11px] font-medium text-brand">
                  <Lock size={11} aria-hidden="true" /> Built in
                </span>
              )}
            </p>
            {category.nameGu && (
              <p lang="gu" className="mt-0.5 text-sm text-gray-500">
                {category.nameGu}
              </p>
            )}
            {category.requiresDescription && (
              <p className="mt-0.5 text-xs text-gray-400">Donors describe the cause when they pick this.</p>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={disabled}
              onClick={startEdit}
              icon={<Pencil size={14} />}
              aria-label={`Edit ${category.name}`}
            >
              Edit
            </Button>
            {!category.isSystem && (
              <Button
                variant="dangerOutline"
                size="sm"
                disabled={disabled}
                loading={busy}
                loadingText="Removing..."
                onClick={onRemove}
                icon={<Trash2 size={14} />}
                aria-label={`Remove ${category.name}`}
              >
                Remove
              </Button>
            )}
          </div>
        </>
      )}
    </li>
  );
}
