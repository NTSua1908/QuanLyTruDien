<?php

namespace App\Traits;

use App\Models\AuditLog;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;
use Illuminate\Support\Facades\Log;

trait AuditLoggable
{
    protected static function bootAuditLoggable()
    {
        // Ghi log khi tạo mới
        static::created(function ($model) {
            self::logAudit('create', $model, null, $model->getAttributes());
        });

        // Ghi log khi cập nhật
        static::updated(function ($model) {
            self::logAudit('update', $model, $model->getOriginal(), $model->getChanges());
        });

        // Ghi log khi xóa
        static::deleted(function ($model) {
            self::logAudit('delete', $model, $model->getAttributes(), null);
        });
    }

    /**
     * Ghi log audit
     */
    protected static function logAudit($action, $model, $oldValues = null, $newValues = null)
    {
        try {
            $user = Auth::user();
            
            AuditLog::create([
                'action' => $action,
                'table_name' => $model->getTable(),
                'record_id' => $model->getKey(),
                'user_id' => $user ? $user->id : null,
                'user_name' => $user ? $user->name : 'Hệ thống',
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'ip_address' => Request::ip(),
                'user_agent' => Request::userAgent(),
                'description' => self::generateDescription($action, $model, $oldValues, $newValues)
            ]);
        } catch (\Exception $e) {
            // Log lỗi nhưng không làm crash ứng dụng
            Log::error('Audit log error: ' . $e->getMessage());
        }
    }

    /**
     * Tạo mô tả cho log
     */
    protected static function generateDescription($action, $model, $oldValues, $newValues)
    {
        $tableName = $model->getTable();
        $recordId = $model->getKey();

        switch ($action) {
            case 'create':
                return "Tạo mới {$tableName} ID: {$recordId}";
            
            case 'update':
                $changes = [];
                if ($oldValues && $newValues) {
                    foreach ($newValues as $field => $newValue) {
                        if (isset($oldValues[$field]) && $oldValues[$field] !== $newValue) {
                            $changes[] = "{$field}: {$oldValues[$field]} → {$newValue}";
                        }
                    }
                }
                return "Cập nhật {$tableName} ID: {$recordId}. Thay đổi: " . implode(', ', $changes);
            
            case 'delete':
                return "Xóa {$tableName} ID: {$recordId}";
            
            default:
                return "Thao tác {$action} trên {$tableName} ID: {$recordId}";
        }
    }
} 