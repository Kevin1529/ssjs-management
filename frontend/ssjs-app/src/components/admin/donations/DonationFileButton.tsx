"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import Button from "@/components/ui/Button";
import { getErrorMessage } from "@/lib/errors";
import { openBlobInNewTab } from "@/lib/open-blob";

interface Props {
  label: string;
  fileName: string;
  load: () => Promise<Blob>;
  onError: (message: string) => void;
}

/** Opens a private file (payment proof or donation receipt) using the admin session. */
export default function DonationFileButton({ label, fileName, load, onError }: Props) {
  const [loading, setLoading] = useState(false);

  const open = async () => {
    setLoading(true);
    try {
      await openBlobInNewTab(load, fileName);
    } catch (error) {
      onError(getErrorMessage(error, `Unable to open the ${label.toLowerCase()}.`));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="secondary"
      loading={loading}
      loadingText="Opening..."
      onClick={() => void open()}
      icon={<FileText size={17} aria-hidden="true" />}
    >
      {label}
    </Button>
  );
}
