export async function writeAudit(client, actorId, action, targetType, targetId, details = {}) {
  await client.query(
    `INSERT INTO audit_logs(actor_id, action, target_type, target_id, details)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [actorId, action, targetType, targetId == null ? null : String(targetId), JSON.stringify(details)],
  )
}
