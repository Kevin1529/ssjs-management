import mongoose, { Schema, Document } from "mongoose";

export const AUDIT_ACTOR_TYPES = ["ADMIN", "PUBLIC", "SYSTEM"] as const;
export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];

export interface IAuditLog extends Document {
  action: string;
  entityType: string;
  entityId: string;
  actorType: AuditActorType;
  actorId?: string;
  ip?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

/** Append-only record of security-relevant actions. Never updated or deleted by the app. */
const AuditLogSchema = new Schema<IAuditLog>(
  {
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true },
    entityId: { type: String, required: true },
    actorType: { type: String, enum: AUDIT_ACTOR_TYPES, required: true },
    actorId: String,
    ip: String,
    metadata: Schema.Types.Mixed,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

AuditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });

export default mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
