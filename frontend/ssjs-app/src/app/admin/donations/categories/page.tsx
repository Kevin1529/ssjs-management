"use client";

import { useState } from "react";
import { Plus, Tags } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import CategoryRow from "@/components/admin/donations/CategoryRow";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Spinner from "@/components/ui/Spinner";
import TextField from "@/components/form/TextField";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import { useConfirm } from "@/hooks/useConfirm";
import { useDonationCategories } from "@/hooks/useDonationCategories";
import { validateCategoryName } from "@/lib/validators";

export default function DonationCategoriesPage() {
  const data = useDonationCategories();
  const { confirm, dialog } = useConfirm();
  const [name, setName] = useState("");
  const [nameGu, setNameGu] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  useResetOnLeave(() => {
    setName("");
    setNameGu("");
    setShowErrors(false);
  });
  const nameError = showErrors ? validateCategoryName(name) : undefined;

  const working = data.busyId !== "";

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowErrors(true);
    if (validateCategoryName(name)) {
      event.currentTarget
        .querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
      return;
    }
    if (await data.add(name, nameGu)) {
      setName("");
      setNameGu("");
      setShowErrors(false);
    }
  };

  return (
    <main className="min-h-screen bg-canvas">
      <AdminPageHeader
        title="Donation Categories"
        onRefresh={data.refresh}
        refreshing={data.fetching}
      />

      <div className="p-5 sm:p-9">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-brand">
            Donation categories
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-gray-500">
            These are the options donors choose from on the Donate form. Changes
            appear on the form straight away. Removing a category never changes
            past donations. &ldquo;Others&rdquo; is built in and cannot be
            removed.
          </p>
        </div>

        <section
          aria-label="Add a category"
          className="mb-6 rounded-2xl border border-line bg-white p-5"
        >
          <h3 className="mb-4 font-semibold text-brand">Add a category</h3>
          <form
            onSubmit={submit}
            noValidate
            className="flex flex-col gap-3 lg:flex-row lg:items-end"
          >
            <TextField
              label="Name (English)"
              required
              className="flex-1"
              value={name}
              maxLength={80}
              error={nameError}
              onBlur={() => setShowErrors(true)}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Anukampa Daan"
            />
            <TextField
              label="Name (Gujarati)"
              lang="gu"
              className="flex-1"
              value={nameGu}
              maxLength={80}
              onChange={(event) => setNameGu(event.target.value)}
              placeholder="ગુજરાતી નામ (optional)"
            />
            <Button
              type="submit"
              loading={data.busyId === "new"}
              loadingText="Adding..."
              disabled={working}
              icon={<Plus size={16} />}
            >
              Add category
            </Button>
          </form>
        </section>

        {data.error && <Alert className="mb-5">{data.error}</Alert>}
        {data.notice && (
          <Alert
            tone={data.notice.tone}
            className="mb-5"
          >
            {data.notice.text}
          </Alert>
        )}

        <section className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="border-b border-line-soft p-5">
            <h3 className="font-semibold text-brand">All categories</h3>
            <p className="mt-1 text-xs text-gray-400">
              {data.categories.length} categories
            </p>
          </div>

          {data.loading ? (
            <div className="flex justify-center p-16">
              <Spinner />
            </div>
          ) : data.categories.length === 0 ? (
            <EmptyState
              icon={Tags}
              title="No categories"
              description="Add a category above so donors have something to choose."
            />
          ) : (
            <ul>
              {data.categories.map((category, index) => (
                <CategoryRow
                  key={category._id}
                  index={index + 1}
                  category={category}
                  busy={data.busyId === category._id}
                  disabled={working}
                  onRename={(newName, newNameGu) =>
                    data.rename(category, newName, newNameGu)
                  }
                  onRemove={async () => {
                    const proceed = await confirm({
                      title: "Remove category?",
                      message: `Remove "${category.name}"? Donors will no longer see it. Past donations are not affected.`,
                      confirmLabel: "Remove",
                      tone: "danger",
                    });
                    if (proceed) void data.remove(category);
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
      {dialog}
    </main>
  );
}
