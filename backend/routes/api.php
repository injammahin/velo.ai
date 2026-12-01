<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\MiniAppController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\TeamBuyController;
use App\Http\Controllers\Api\UploadController;
use App\Models\MiniApp;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    $appsCount = MiniApp::count();
    $dbName = DB::connection()->getDatabaseName();
    return response()->json([
        'status' => 'ok',
        'service' => 'BanglaOS Laravel API',
        'database' => 'mysql',
        'dbName' => $dbName,
        'appsCount' => $appsCount,
        'timestamp' => now()->toISOString(),
    ]);
});

Route::get('/apps', [MiniAppController::class, 'index']);
Route::post('/apps', [MiniAppController::class, 'store']);
Route::get('/apps/{slug}', [MiniAppController::class, 'show']);
Route::patch('/apps/{slug}', [MiniAppController::class, 'update']);
Route::delete('/apps/{slug}', [MiniAppController::class, 'destroy']);

Route::get('/orders', [OrderController::class, 'index']);
Route::post('/orders', [OrderController::class, 'store']);
Route::patch('/orders/{orderCode}', [OrderController::class, 'update']);

Route::post('/team-buy', [TeamBuyController::class, 'store']);

Route::post('/upload', [UploadController::class, 'store']);
Route::get('/uploads/{filename}', [UploadController::class, 'show']);

// Super Admin endpoints
Route::post('/admin/login', [AdminController::class, 'login']);
Route::get('/admin/overview', [AdminController::class, 'overview']);
Route::patch('/admin/apps/{slug}', [AdminController::class, 'updateShop']);
Route::delete('/admin/apps/{slug}', [AdminController::class, 'deleteShop']);
Route::patch('/admin/orders/{orderCode}', [AdminController::class, 'updateOrder']);
Route::delete('/admin/orders/{orderCode}', [AdminController::class, 'deleteOrder']);
Route::delete('/admin/team-buys/{teamUid}', [AdminController::class, 'deleteTeamBuy']);
