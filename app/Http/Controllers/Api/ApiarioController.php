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
    public function index()
    {
        return Apiario::orderBy('nombre')->get();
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
    public function show(Apiario $apiario)
    {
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
