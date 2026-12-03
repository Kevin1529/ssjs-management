import { CATEGORY_LIMITS } from "../constants/donation";
import { AppError } from "../utils/AppError";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (value: unknown) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");

// Control characters and angle brackets have no place in a category name.
const FORBIDDEN = /[\u0000-\u001F\u007F<>]/;

export interface CategoryInput {
  name: string;
  nameGu: string;
}

export function parseCategoryInput(body: unknown, { partial = false } = {}): Partial<CategoryInput> {
  const data = isRecord(body) ? body : {};
  const result: Partial<CategoryInput> = {};

  if (!partial || data.name !== undefined) {
    const name = text(data.name);
    const { min, max } = CATEGORY_LIMITS.name;
    if (!name) throw AppError.badRequest("Category name is required");
    if (name.length < min || name.length > max) {
      throw AppError.badRequest(`Category name must be ${min}-${max} characters`);
    }
    if (FORBIDDEN.test(name)) throw AppError.badRequest("Category name contains invalid characters");
    result.name = name;
  }

  if (data.nameGu !== undefined) {
    const nameGu = text(data.nameGu);
    if (nameGu.length > CATEGORY_LIMITS.nameGu.max) {
      throw AppError.badRequest(`Gujarati name must be ${CATEGORY_LIMITS.nameGu.max} characters or fewer`);
    }
    if (FORBIDDEN.test(nameGu)) throw AppError.badRequest("Gujarati name contains invalid characters");
    result.nameGu = nameGu;
  } else if (!partial) {
    result.nameGu = "";
  }

  if (partial && Object.keys(result).length === 0) {
    throw AppError.badRequest("Nothing to update");
  }
  return result;
}

/** "Swami Vatsalya!" -> "SWAMI_VATSALYA". Falls back to a random suffix for non-Latin names. */
export function generateCategoryCode(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase()
    .slice(0, 40);
  return base || `CATEGORY_${Date.now().toString(36).toUpperCase()}`;
}
