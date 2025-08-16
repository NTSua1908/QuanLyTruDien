<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PoleController;
use App\Http\Controllers\PowerLineController;
use App\Http\Controllers\PathFindingController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\FeedbackController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});

Route::post('/login', [AuthController::class, 'login']);
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
});

// Poles
Route::get('/poles', [PoleController::class, 'index']);
Route::get('/poles/{id}', [PoleController::class, 'show']);
Route::post('/poles', [PoleController::class, 'store']);
Route::put('/poles/{id}', [PoleController::class, 'update']);
Route::delete('/poles/{id}', [PoleController::class, 'destroy']);
Route::get('/poles/search', [PoleController::class, 'search']);
Route::get('/poles/nearby', [PoleController::class, 'nearby']);

// Power Lines
Route::get('/lines', [PowerLineController::class, 'index']);
Route::get('/lines/{id}', [PowerLineController::class, 'show']);
Route::post('/lines', [PowerLineController::class, 'store']);
Route::put('/lines/{id}', [PowerLineController::class, 'update']);
Route::delete('/lines/{id}', [PowerLineController::class, 'destroy']);
Route::get('/lines/within', [PowerLineController::class, 'within']);

// Path Finding - Tìm đường đi giữa hai trụ điện
Route::get('/pathfinding/poles', [PathFindingController::class, 'getPolesForPathfinding']);
Route::post('/pathfinding/find-path', [PathFindingController::class, 'findPath']);

// Audit Logs - Nhật ký hoạt động
Route::get('/audit-logs', [AuditLogController::class, 'index']);
Route::get('/audit-logs/statistics', [AuditLogController::class, 'statistics']);
Route::get('/audit-logs/pole/{poleId}', [AuditLogController::class, 'getPoleLogs']);
Route::get('/audit-logs/{id}', [AuditLogController::class, 'show']);
Route::get('/audit-logs/export', [AuditLogController::class, 'export']);

// Feedback - Quản lý phản hồi
Route::get('/feedback', [FeedbackController::class, 'index']);
Route::post('/feedback', [FeedbackController::class, 'store']);
Route::get('/feedback/{id}', [FeedbackController::class, 'show']);
Route::put('/feedback/{id}/status', [FeedbackController::class, 'updateStatus']);
Route::post('/feedback/upload-image', [FeedbackController::class, 'uploadImage']);
Route::get('/feedback/statistics', [FeedbackController::class, 'statistics']);
