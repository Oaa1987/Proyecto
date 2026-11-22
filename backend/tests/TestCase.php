<?php

namespace Tests;

use Illuminate\Contracts\Validation\UncompromisedVerifier;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Http;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Los tests no salen a internet: por defecto, ninguna contraseña aparece en filtraciones
        // (Password::uncompromised() consultaría Have I Been Pwned)
        $this->app->instance(UncompromisedVerifier::class, new class implements UncompromisedVerifier
        {
            public function verify($data): bool
            {
                return true;
            }
        });
    }

    /**
     * Vuelve al verificador real y simula que Have I Been Pwned conoce esta contraseña.
     * La API recibe los 5 primeros caracteres del SHA-1 y devuelve los finales conocidos con sus apariciones.
     */
    protected function contrasenaFiltrada(string $password): void
    {
        $this->app->forgetInstance(UncompromisedVerifier::class);
        $hash = strtoupper(sha1($password));

        Http::fake(['api.pwnedpasswords.com/range/'.substr($hash, 0, 5) => Http::response(substr($hash, 5).':12345')]);
    }
}
