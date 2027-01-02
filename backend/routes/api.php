<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AlertaController;
use App\Http\Controllers\Api\AlimentacionController;
use App\Http\Controllers\Api\ApiarioController;
use App\Http\Controllers\Api\AsistenteController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ColmenaController;
use App\Http\Controllers\Api\CopiaController;
use App\Http\Controllers\Api\MaterialController;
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

// Recuperar la contraseña: con su propio contador, para que fallar el login no impida pedir el enlace
Route::middleware('throttle:6,1,recuperar')->prefix('password')->group(function () {
    Route::post('/olvidada', [AuthController::class, 'olvidarPassword']);
    Route::post('/restablecer', [AuthController::class, 'restablecerPassword']);
});

// Confirmar el email con el enlace del correo. El nombre es el que usa Laravel para firmarlo
Route::post('/email/verificar', [AuthController::class, 'verificarEmail'])
    ->middleware('throttle:6,1,verificar')
    ->name('verification.verify');

// Rutas que requieren token (cabecera Authorization: Bearer <token>)
Route::middleware('auth:sanctum')->group(function () {
    // La cuenta propia: para apicultores y administradores
    Route::get('/user', function (Request $request) {
        // Con cuántos apiarios y colmenas tiene: los contadores de la cuenta gratis en Perfil y en el apiario
        return $request->user()->loadCount(['apiarios', 'colmenas']);
    });
    Route::post('/logout', [AuthController::class, 'logout']);
    // 3 por hora: el plan gratuito de Resend solo envía 100 correos al día entre todas las cuentas
    Route::post('/email/reenviar', [AuthController::class, 'reenviarVerificacion'])->middleware('throttle:3,60,reenviar');
    Route::delete('/user', [AuthController::class, 'destroy'])->middleware('throttle:6,1,cuenta');
    // Pide la contraseña: como en borrar la cuenta o cambiarla, 6 intentos por minuto para que no se pueda adivinar
    Route::put('/user', [AuthController::class, 'update'])->middleware('throttle:6,1,cuenta');
    Route::put('/user/password', [AuthController::class, 'updatePassword'])->middleware('throttle:6,1,cuenta');

    // Gestión apícola y MaIA: solo apicultores. La cuenta admin es para administrar y aquí recibe
    // un 403 con el mensaje del Gate "apicultor" (AppServiceProvider)
    Route::middleware('can:apicultor')->group(function () {
        Route::get('/resumen', ResumenController::class);
        Route::get('/alertas', AlertaController::class);
        // Todo lo del usuario de una vez, para verlo sin conexión (frontend: src/api/copia.js)
        Route::get('/copia', CopiaController::class);
        Route::post('/apiarios/{apiario}/colmenas', [ColmenaController::class, 'store']);
        Route::get('/colmenas/{colmena}', [ColmenaController::class, 'show']);
        Route::put('/colmenas/{colmena}', [ColmenaController::class, 'update']);
        Route::delete('/colmenas/{colmena}', [ColmenaController::class, 'destroy']);

        // Historial de la colmena: se crea desde la colmena y se corrige o borra por su id.
        // Corregir y borrar se permite también en colmenas muertas o vendidas (Update*Request)
        // Revisiones
        Route::get('/revisiones/dictadas', [RevisionController::class, 'dictadas']);
        Route::post('/colmenas/{colmena}/revisiones', [RevisionController::class, 'store']);
        Route::put('/revisiones/{revision}', [RevisionController::class, 'update']);
        Route::delete('/revisiones/{revision}', [RevisionController::class, 'destroy']);
        // Tratamientos
        Route::post('/apiarios/{apiario}/tratamientos', [TratamientoController::class, 'storeVarias']);
        Route::get('/apiarios/{apiario}/tratamientos', [TratamientoController::class, 'index']);
        Route::post('/colmenas/{colmena}/tratamientos', [TratamientoController::class, 'store']);
        Route::patch('/tratamientos/{tratamiento}/finalizar', [TratamientoController::class, 'finalizar']);
        Route::put('/tratamientos/{tratamiento}', [TratamientoController::class, 'update']);
        Route::delete('/tratamientos/{tratamiento}', [TratamientoController::class, 'destroy']);
        // Alimentaciones
        Route::post('/apiarios/{apiario}/alimentaciones', [AlimentacionController::class, 'storeVarias']);
        Route::post('/colmenas/{colmena}/alimentaciones', [AlimentacionController::class, 'store']);
        Route::put('/alimentaciones/{alimentacion}', [AlimentacionController::class, 'update']);
        Route::delete('/alimentaciones/{alimentacion}', [AlimentacionController::class, 'destroy']);
        // Reinas
        Route::post('/colmenas/{colmena}/reinas', [ReinaController::class, 'store']);
        Route::put('/reinas/{reina}', [ReinaController::class, 'update']);
        Route::delete('/reinas/{reina}', [ReinaController::class, 'destroy']);

        // Cada llamada a la IA cuesta dinero: entre las tres rutas, máximo 10 por minuto y usuario,
        // y solo con el email confirmado (Gate "usar-maia", AppServiceProvider)
        Route::middleware(['can:usar-maia', 'throttle:10,1,ia'])->group(function () {
            Route::post('/asistente', AsistenteController::class);
            Route::post('/asistente/revision', [AsistenteController::class, 'revision']);
            Route::post('/tareas/generar', [TareaController::class, 'generar']);
        });
        Route::get('/asistente', [AsistenteController::class, 'historial']);
        Route::delete('/asistente/{consultaId}', [AsistenteController::class, 'destroy'])->whereNumber('consultaId');
        Route::get('/tareas', [TareaController::class, 'index']);
        Route::put('/tareas/automaticas', [TareaController::class, 'automaticas']);
        Route::patch('/tareas/{tarea}', [TareaController::class, 'update']);
        Route::delete('/tareas/{tarea}', [TareaController::class, 'destroy']);

        Route::apiResource('apiarios', ApiarioController::class)->middlewareFor('destroy', 'throttle:6,1,borrar-apiario');

        Route::put('/materiales/avisos', [MaterialController::class, 'avisos']);
        Route::get('/materiales/{material}/movimientos', [MaterialController::class, 'movimientos']);
        Route::post('/materiales/envasar', [MaterialController::class, 'envasar'])->middleware('throttle:30,1,envasar');
        // Inventario de la Base. parameters(): Laravel saca el singular en inglés y lo llamaría {materiale}
        Route::apiResource('materiales', MaterialController::class)->except('show')->parameters(['materiales' => 'material'])
            ->middlewareFor('update', 'throttle:60,1,materiales'); // cada cambio de cantidad escribe en el historial
    });

    // Zona de administración: el Gate "administrar" (AppServiceProvider) da 403 a quien no es admin
    Route::middleware('can:administrar')->prefix('admin')->group(function () {
        Route::get('/usuarios', [AdminController::class, 'usuarios']);
        Route::patch('/usuarios/{user}/plan', [AdminController::class, 'plan']);
        // Pide la contraseña del admin: 6 intentos por minuto para que no se pueda adivinar
        Route::delete('/usuarios/{user}', [AdminController::class, 'destroy'])->middleware('throttle:6,1,admin-borrar');
    });
});
