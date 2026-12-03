import AuditLog, { type AuditActorType } from "../models/AuditLog";

interface AuditEntry {
  action: string;
  entityType: string;
  entityId: string;
  actorType: AuditActorType;
  actorId?: string;
  ip?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Writes an audit record. A logging failure must never undo or block the
 * business action that already succeeded, so errors are reported, not thrown.
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    await AuditLog.create(entry);
  } catch (error) {
    console.error("Failed to write audit log:", entry.action, entry.entityId, error);
  }
}
