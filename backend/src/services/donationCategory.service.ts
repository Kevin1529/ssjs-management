import {
  AUDIT_ACTIONS,
  CATEGORY_LIMITS,
  DEFAULT_DONATION_CATEGORIES,
  OTHER_CATEGORY,
  OTHER_SORT_ORDER,
} from "../constants/donation";
import DonationCategory, { type IDonationCategory } from "../models/DonationCategory";
import { AppError } from "../utils/AppError";
import { generateCategoryCode, type CategoryInput } from "../validators/donationCategory.validator";
import { recordAudit } from "./audit.service";

export interface CategoryView {
  _id: string;
  code: string;
  name: string;
  nameGu: string;
  isSystem: boolean;
  requiresDescription: boolean;
  sortOrder: number;
}

const toView = (row: IDonationCategory): CategoryView => ({
  _id: String(row._id),
  code: row.code,
  name: row.name,
  nameGu: row.nameGu || "",
  isSystem: row.isSystem,
  requiresDescription: row.requiresDescription,
  sortOrder: row.sortOrder,
});

const isDuplicateKey = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;

let seeding: Promise<void> | null = null;

/**
 * First run: copies the default list into the database. Every run: makes sure the
 * built-in "Others" exists. Admin removals of the defaults are never undone.
 */
export function ensureDefaultCategories(): Promise<void> {
  seeding ??= (async () => {
    if ((await DonationCategory.estimatedDocumentCount()) === 0) {
      try {
        await DonationCategory.insertMany(
          DEFAULT_DONATION_CATEGORIES.map((item, index) => ({
            ...item,
            sortOrder: (index + 1) * 10,
            requiresDescription: false,
            isSystem: false,
          })),
          { ordered: false },
        );
      } catch (error) {
        // A second server instance seeding at the same moment is fine.
        if (!isDuplicateKey(error) && !(error as { writeErrors?: unknown }).writeErrors) throw error;
      }
    }

    await DonationCategory.updateOne(
      { code: OTHER_CATEGORY.code },
      {
        $setOnInsert: {
          code: OTHER_CATEGORY.code,
          name: OTHER_CATEGORY.name,
          nameGu: OTHER_CATEGORY.nameGu,
        },
        $set: { isSystem: true, requiresDescription: true, sortOrder: OTHER_SORT_ORDER },
      },
      { upsert: true },
    );
  })().catch((error) => {
    seeding = null; // retry on the next request
    throw error;
  });
  return seeding;
}

export async function listCategories(): Promise<CategoryView[]> {
  await ensureDefaultCategories();
  const rows = await DonationCategory.find().sort({ sortOrder: 1, name: 1 });
  return rows.map(toView);
}

interface Actor {
  adminId: string;
  ip?: string;
}

export async function createCategory(input: CategoryInput, actor: Actor): Promise<CategoryView> {
  await ensureDefaultCategories();

  if ((await DonationCategory.countDocuments()) >= CATEGORY_LIMITS.maxCount) {
    throw AppError.badRequest(`You can have at most ${CATEGORY_LIMITS.maxCount} categories`);
  }
  await assertNameFree(input.name);

  // New categories go after the last regular one and always before "Others".
  const last = await DonationCategory.findOne({ isSystem: false }).sort({ sortOrder: -1 });
  const sortOrder = (last?.sortOrder ?? 0) + 10;

  let code = generateCategoryCode(input.name);
  if (await DonationCategory.exists({ code })) code = `${code}_${Date.now().toString(36).toUpperCase()}`;

  try {
    const row = await DonationCategory.create({ ...input, code, sortOrder });
    await recordAudit({
      action: AUDIT_ACTIONS.categoryCreated,
      entityType: "DonationCategory",
      entityId: String(row._id),
      actorType: "ADMIN",
      actorId: actor.adminId,
      ip: actor.ip,
      metadata: { code, name: input.name },
    });
    return toView(row);
  } catch (error) {
    if (isDuplicateKey(error)) throw AppError.conflict("A category with this name already exists");
    throw error;
  }
}

export async function updateCategory(
  id: string,
  input: Partial<CategoryInput>,
  actor: Actor,
): Promise<CategoryView> {
  const existing = await DonationCategory.findById(id);
  if (!existing) throw AppError.notFound("Category not found");

  if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    await assertNameFree(input.name, id);
  }

  const before = { name: existing.name, nameGu: existing.nameGu };
  if (input.name !== undefined) existing.name = input.name;
  if (input.nameGu !== undefined) existing.nameGu = input.nameGu;
  await existing.save();

  await recordAudit({
    action: AUDIT_ACTIONS.categoryUpdated,
    entityType: "DonationCategory",
    entityId: id,
    actorType: "ADMIN",
    actorId: actor.adminId,
    ip: actor.ip,
    metadata: { code: existing.code, before, after: { name: existing.name, nameGu: existing.nameGu } },
  });
  return toView(existing);
}

export async function deleteCategory(id: string, actor: Actor): Promise<void> {
  const existing = await DonationCategory.findById(id);
  if (!existing) throw AppError.notFound("Category not found");
  if (existing.isSystem) throw AppError.badRequest(`"${existing.name}" is built in and cannot be removed`);

  await DonationCategory.deleteOne({ _id: id, isSystem: false });

  await recordAudit({
    action: AUDIT_ACTIONS.categoryDeleted,
    entityType: "DonationCategory",
    entityId: id,
    actorType: "ADMIN",
    actorId: actor.adminId,
    ip: actor.ip,
    metadata: { code: existing.code, name: existing.name },
  });
}

async function assertNameFree(name: string, exceptId?: string) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const clash = await DonationCategory.findOne({
    name: new RegExp(`^${escaped}$`, "i"),
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
  if (clash) throw AppError.conflict("A category with this name already exists");
}
