<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Permiso para la zona de administración: solo las cuentas con rol "admin".
        // Es un Gate y no una Policy porque no protege un modelo concreto, sino toda una zona
        Gate::define('administrar', fn (User $user): bool => $user->rol === 'admin');
    }
}
