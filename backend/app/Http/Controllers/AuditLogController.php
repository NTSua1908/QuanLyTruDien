<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Pole;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuditLogController extends Controller
{
    /**
     * Lấy danh sách nhật ký hoạt động
     */
    public function index(Request $request)
    {
        $query = AuditLog::orderBy('created_at', 'desc');

        // Lọc theo bảng
        if ($request->has('table_name') && $request->table_name) {
            $query->where('table_name', $request->table_name);
        }

        // Lọc theo hành động
        if ($request->has('action') && $request->action) {
            $query->where('action', $request->action);
        }

        // Lọc theo người dùng
        if ($request->has('user_id') && $request->user_id) {
            $query->where('user_id', $request->user_id);
        }

        // Lọc theo trụ điện cụ thể
        if ($request->has('pole_id') && $request->pole_id) {
            $query->where('table_name', 'poles')
                  ->where('record_id', $request->pole_id);
        }

        // Lọc theo ngày
        if ($request->has('date_from') && $request->date_from) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }

        if ($request->has('date_to') && $request->date_to) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }

        // Tìm kiếm theo mô tả
        if ($request->has('search') && $request->search) {
            $query->where(function($q) use ($request) {
                $q->where('description', 'like', '%' . $request->search . '%')
                  ->orWhere('user_name', 'like', '%' . $request->search . '%');
            });
        }

        $logs = $query->paginate(20);

        return response()->json([
            'success' => true,
            'data' => $logs,
            'filters' => [
                'table_name' => $request->table_name,
                'action' => $request->action,
                'user_id' => $request->user_id,
                'pole_id' => $request->pole_id,
                'date_from' => $request->date_from,
                'date_to' => $request->date_to,
                'search' => $request->search
            ]
        ]);
    }

    /**
     * Lấy thống kê nhật ký hoạt động
     */
    public function statistics(Request $request)
    {
        $dateFrom = $request->date_from ?? now()->subDays(30);
        $dateTo = $request->date_to ?? now();

        $stats = [
            'total_actions' => AuditLog::whereBetween('created_at', [$dateFrom, $dateTo])->count(),
            'actions_by_type' => AuditLog::whereBetween('created_at', [$dateFrom, $dateTo])
                ->select('action', DB::raw('count(*) as count'))
                ->groupBy('action')
                ->get(),
            'actions_by_table' => AuditLog::whereBetween('created_at', [$dateFrom, $dateTo])
                ->select('table_name', DB::raw('count(*) as count'))
                ->groupBy('table_name')
                ->get(),
            'actions_by_user' => AuditLog::whereBetween('created_at', [$dateFrom, $dateTo])
                ->select('user_name', DB::raw('count(*) as count'))
                ->groupBy('user_name')
                ->orderBy('count', 'desc')
                ->limit(10)
                ->get(),
            'daily_activity' => AuditLog::whereBetween('created_at', [$dateFrom, $dateTo])
                ->select(DB::raw('DATE(created_at) as date'), DB::raw('count(*) as count'))
                ->groupBy('date')
                ->orderBy('date')
                ->get()
        ];

        return response()->json([
            'success' => true,
            'data' => $stats
        ]);
    }

    /**
     * Lấy nhật ký hoạt động của một trụ điện cụ thể
     */
    public function getPoleLogs($poleId)
    {
        $logs = AuditLog::where('table_name', 'poles')
            ->where('record_id', $poleId)
            ->orderBy('created_at', 'desc')
            ->get();

        $pole = Pole::find($poleId);

        return response()->json([
            'success' => true,
            'data' => [
                'pole' => $pole,
                'logs' => $logs
            ]
        ]);
    }

    /**
     * Lấy chi tiết một log entry
     */
    public function show($id)
    {
        $log = AuditLog::find($id);

        if (!$log) {
            return response()->json([
                'success' => false,
                'message' => 'Không tìm thấy nhật ký'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $log
        ]);
    }

    /**
     * Export nhật ký ra file
     */
    public function export(Request $request)
    {
        $query = AuditLog::orderBy('created_at', 'desc');

        // Áp dụng các filter tương tự như index
        if ($request->has('table_name') && $request->table_name) {
            $query->where('table_name', $request->table_name);
        }

        if ($request->has('action') && $request->action) {
            $query->where('action', $request->action);
        }

        if ($request->has('date_from') && $request->date_from) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }

        if ($request->has('date_to') && $request->date_to) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }

        $logs = $query->get();

        // Format dữ liệu cho export
        $exportData = $logs->map(function($log) {
            return [
                'Thời gian' => $log->created_at->format('d/m/Y H:i:s'),
                'Hành động' => $log->action_description,
                'Bảng' => $log->table_name_description,
                'ID bản ghi' => $log->record_id,
                'Người thao tác' => $log->user_name,
                'IP' => $log->ip_address,
                'Mô tả' => $log->description,
                'Giá trị cũ' => $log->old_values ? json_encode($log->old_values, JSON_UNESCAPED_UNICODE) : '',
                'Giá trị mới' => $log->new_values ? json_encode($log->new_values, JSON_UNESCAPED_UNICODE) : ''
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $exportData,
            'filename' => 'audit_logs_' . now()->format('Y-m-d_H-i-s') . '.json'
        ]);
    }
} 