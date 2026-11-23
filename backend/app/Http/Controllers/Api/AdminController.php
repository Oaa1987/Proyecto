<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Apiario;
use App\Models\Colmena;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class AdminController extends Controller
{
    /**
     * Lista de cuentas con cuántos apiarios y colmenas tiene cada una, y los totales.
     * Solo datos generales: nada de lo que hay dentro de los apiarios. El permiso lo pone la ruta (can:administrar).
     */
    public function usuarios(): JsonResponse
    {
        // shortcut: sin paginar, vale mientras haya pocos cientos de cuentas; con más, paginate()
        $usuarios = User::query()
            ->select(['id', 'name', 'email', 'rol', 'created_at'])
            ->withCount(['apiarios', 'colmenas'])
            ->latest()
            ->get();

        return response()->json([
            'totales' => [
                'usuarios' => $usuarios->count(),
                'apiarios' => Apiario::count(),
                'colmenas' => Colmena::count(),
            ],
            'usuarios' => $usuarios,
        ]);
    }
}
