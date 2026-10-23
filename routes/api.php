<?php

use App\Http\Controllers\Api\ApiarioController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Provisional: sin autenticación hasta que montemos el login con Sanctum
Route::apiResource('apiarios', ApiarioController::class)->only(['index', 'show']);
