<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Apiario;
use Illuminate\Http\Request;

class ApiarioController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        return $request->user()->apiarios()->orderBy('nombre')->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, Apiario $apiario)
    {
        // Un apicultor no puede ver apiarios de otro: respondemos como si no existiera
        abort_if($apiario->user()->isNot($request->user()), 404);

        return $apiario;
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Apiario $apiario)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Apiario $apiario)
    {
        //
    }
}
