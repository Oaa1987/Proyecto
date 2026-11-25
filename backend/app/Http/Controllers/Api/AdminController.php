<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminDestroyUserRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AdminController extends Controller
{
    /**
     * Lista de cuentas: solo datos generales, nada de lo que hay dentro de los apiarios.
     * El permiso lo pone la ruta (can:administrar).
     */
    public function usuarios(): JsonResponse
    {
        // shortcut: sin paginar, vale mientras haya pocos cientos de cuentas; con más, paginate()
        return response()->json(
            User::query()->select(['id', 'name', 'email', 'rol', 'created_at'])->latest()->get(),
        );
    }

    /**
     * Borra la cuenta de un apicultor con todos sus datos (las claves ajenas van en cascada),
     * igual que cuando la borra él mismo desde Perfil. Quién se puede borrar lo decide el Form Request.
     */
    public function destroy(AdminDestroyUserRequest $request, User $user): Response
    {
        DB::transaction(function () use ($user) {
            $user->tokens()->delete(); // cierra sus sesiones abiertas
            $user->delete();
        });

        // Auditoría: queda quién borró qué cuenta y cuándo. Solo ids, sin email ni nombre (minimización de datos)
        Log::notice("Admin {$request->user()->id} borró la cuenta {$user->id}");

        return response()->noContent();
    }
}
