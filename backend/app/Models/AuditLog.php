<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class AuditLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'action',
        'table_name',
        'record_id',
        'user_id',
        'user_name',
        'old_values',
        'new_values',
        'ip_address',
        'user_agent',
        'description'
    ];

    protected $casts = [
        'old_values' => 'array',
        'new_values' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    /**
     * Mối quan hệ với User (chỉ khi bảng users tồn tại)
     */
    public function user()
    {
        if (Schema::hasTable('users')) {
            return $this->belongsTo(User::class);
        }
        return null;
    }

    /**
     * Lấy thông tin trụ điện liên quan
     */
    public function pole()
    {
        if ($this->table_name === 'poles' && Schema::hasTable('poles')) {
            return $this->belongsTo(Pole::class, 'record_id');
        }
        return null;
    }

    /**
     * Lấy thông tin tuyến điện liên quan
     */
    public function powerLine()
    {
        if ($this->table_name === 'power_lines' && Schema::hasTable('power_lines')) {
            return $this->belongsTo(PowerLine::class, 'record_id');
        }
        return null;
    }

    /**
     * Lấy mô tả hành động bằng tiếng Việt
     */
    public function getActionDescriptionAttribute()
    {
        $actions = [
            'create' => 'Thêm mới',
            'update' => 'Cập nhật',
            'delete' => 'Xóa'
        ];

        return $actions[$this->action] ?? $this->action;
    }

    /**
     * Lấy tên bảng bằng tiếng Việt
     */
    public function getTableNameDescriptionAttribute()
    {
        $tables = [
            'poles' => 'Trụ điện',
            'power_lines' => 'Tuyến điện'
        ];

        return $tables[$this->table_name] ?? $this->table_name;
    }

    /**
     * Lấy mô tả chi tiết thay đổi
     */
    public function getChangeDescriptionAttribute()
    {
        if ($this->action === 'create') {
            return "Tạo mới {$this->table_name_description}";
        }

        if ($this->action === 'delete') {
            return "Xóa {$this->table_name_description}";
        }

        if ($this->action === 'update' && $this->old_values && $this->new_values) {
            $changes = [];
            foreach ($this->new_values as $field => $newValue) {
                if (isset($this->old_values[$field]) && $this->old_values[$field] !== $newValue) {
                    $changes[] = "{$field}: {$this->old_values[$field]} → {$newValue}";
                }
            }
            return "Cập nhật: " . implode(', ', $changes);
        }

        return $this->description ?? "Thao tác {$this->action_description}";
    }
} 