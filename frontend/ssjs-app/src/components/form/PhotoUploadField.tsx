import { ImagePlus } from "lucide-react";
import { PHOTO_ACCEPT, PHOTO_UPLOAD } from "@/constants/upload";
import ProfilePhoto from "@/components/ui/ProfilePhoto";
import FileInputButton from "./FileInputButton";

interface PhotoUploadFieldProps {
  /** Saved photo URL. */
  photoUrl: string;
  /** Local preview of a chosen photo that has not been submitted yet. */
  pendingPreviewUrl?: string;
  uploading?: boolean;
  onSelect: (file?: File) => void;
  onRemove: () => void;
}

export default function PhotoUploadField({
  photoUrl,
  pendingPreviewUrl,
  uploading = false,
  onSelect,
  onRemove,
}: PhotoUploadFieldProps) {
  const shown = pendingPreviewUrl || photoUrl;

  return (
    <div className="flex flex-wrap items-center gap-4">
      <ProfilePhoto
        src={shown}
        alt="Profile preview"
        size={80}
        fallback={<ImagePlus aria-hidden="true" />}
      />

      <div>
        <FileInputButton
          icon={<ImagePlus size={17} />}
          accept={PHOTO_ACCEPT}
          disabled={uploading}
          onFiles={(files) => onSelect(files?.[0])}
        >
          {uploading ? "Uploading..." : shown ? "Change photo" : "Select photo"}
        </FileInputButton>

        {shown && (
          <button
            type="button"
            onClick={onRemove}
            className="ml-3 text-sm text-red-600 hover:underline"
          >
            Remove
          </button>
        )}
        <p className="mt-2 text-xs text-gray-500">
          {pendingPreviewUrl ? "Selected. It will be uploaded when you submit." : PHOTO_UPLOAD.hint}
        </p>
      </div>
    </div>
  );
}
