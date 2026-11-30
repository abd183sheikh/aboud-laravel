<?php

namespace App\Services;

use App\Models\AuditLog;

class Audit
{
    public static function log(string $action, ?int $userId = null, ?string $entity = null, ?string $entityId = null, ?array $metadata = null): void
    {
        AuditLog::create([
            'user_id' => $userId, 'action' => $action, 'entity' => $entity,
            'entity_id' => $entityId, 'metadata' => $metadata, 'created_at' => now(),
        ]);
    }
}
