<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AlimentacionController;
use App\Http\Controllers\Api\ApiarioController;
use App\Http\Controllers\Api\AsistenteController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ColmenaController;
use App\Http\Controllers\Api\ReinaController;
use App\Http\Controllers\Api\ResumenController;
use App\Http\Controllers\Api\RevisionController;
use App\Http\Controllers\Api\TareaController;
use App\Http\Controllers\Api\TratamientoController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Cada límite lleva nombre (tercer parámetro): sin él, Laravel usa un solo contador por usuario
// para todas las rutas con throttle, y gastar el de MaIA bloquearía cambiar la contraseña

// Rutas públicas (máximo 6 intentos por minuto, para frenar ataques de fuerza bruta)
Route::middleware('throttle:6,1,acceso')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Rutas que requieren token (cabecera Authorization: Bearer <token>)
Route::middleware('auth:sanctum')->group(function () {
    // La cuenta propia: para apicultores y administradores
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::delete('/user', [AuthController::class, 'destroy'])->middleware('throttle:6,1,cuenta');
    // Pide la contraseña: como en borrar la cuenta o cambiarla, 6 intentos por minuto para que no se pueda adivinar
    Route::put('/user', [AuthController::class, 'update'])->middleware('throttle:6,1,cuenta');
    Route::put('/user/password', [AuthController::class, 'updatePassword'])->middleware('throttle:6,1,cuenta');

    // Gestión apícola y MaIA: solo apicultores. La cuenta admin es para administrar y aquí recibe
    // un 403 con el mensaje del Gate "apicultor" (AppServiceProvider)
    Route::middleware('can:apicultor')->group(function () {
        Route::get('/resumen', ResumenController::class);
        Route::post('/apiarios/{apiario}/colmenas', [ColmenaController::class, 'store']);
        Route::get('/colmenas/{colmena}', [ColmenaController::class, 'show']);
        Route::put('/colmenas/{colmena}', [ColmenaController::class, 'update']);
        Route::delete('/colmenas/{colmena}', [ColmenaController::class, 'destroy']);
        Route::post('/colmenas/{colmena}/revisiones', [RevisionController::class, 'store']);
        Route::post('/apiarios/{apiario}/tratamientos', [TratamientoController::class, 'storeVarias']);
        Route::get('/apiarios/{apiario}/tratamientos', [TratamientoController::class, 'index']);
        Route::post('/colmenas/{colmena}/tratamientos', [TratamientoController::class, 'store']);
        Route::post('/colmenas/{colmena}/alimentaciones', [AlimentacionController::class, 'store']);
        Route::post('/colmenas/{colmena}/reinas', [ReinaController::class, 'store']);
        Route::patch('/tratamientos/{tratamiento}/finalizar', [TratamientoController::class, 'finalizar']);
        // Cada llamada a la IA cuesta dinero: entre preguntas y tareas, máximo 10 por minuto y usuario
        Route::post('/asistente', AsistenteController::class)->middleware('throttle:10,1,ia');
        Route::get('/asistente', [AsistenteController::class, 'historial']);
        Route::get('/tareas', [TareaController::class, 'index']);
        // También llama a la IA: comparte el límite "ia" con las consultas
        Route::post('/tareas/generar', [TareaController::class, 'generar'])->middleware('throttle:10,1,ia');
        Route::put('/tareas/automaticas', [TareaController::class, 'automaticas']);
        Route::patch('/tareas/{tarea}', [TareaController::class, 'update']);
        Route::delete('/tareas/{tarea}', [TareaController::class, 'destroy']);

        Route::apiResource('apiarios', ApiarioController::class)->middlewareFor('destroy', 'throttle:6,1,borrar-apiario');
    });

    // Zona de administración: el Gate "administrar" (AppServiceProvider) da 403 a quien no es admin
    Route::middleware('can:administrar')->prefix('admin')->group(function () {
        Route::get('/usuarios', [AdminController::class, 'usuarios']);
        // Pide la contraseña del admin: 6 intentos por minuto para que no se pueda adivinar
        Route::delete('/usuarios/{user}', [AdminController::class, 'destroy'])->middleware('throttle:6,1,admin-borrar');
    });
});
