<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use RuntimeException;

// Habla con la IA a través de OpenRouter. Va aparte del controlador para que, si cambiamos
// de proveedor, solo haya que tocar este archivo
class AsistenteIAService
{
    // Instrucciones fijas que recibe la IA antes de cada pregunta
    private const INSTRUCCIONES = 'Eres MaIA, el asistente de Nectara, una aplicación para apicultores. '
        .'Responde siempre en español, de forma clara y breve (como mucho unos pocos párrafos). '
        .'Layens, Langstroth, Dadant, Perfección y Lusitana son tipos de colmena, no razas de abeja. '
        .'Si no estás seguro de algo, dilo en vez de inventarlo. '
        .'Solo respondes dudas de apicultura; si te preguntan otra cosa, dilo amablemente. '
        .'Al final tienes los datos del usuario en JSON: sus apiarios y colmenas, con la última revisión, '
        .'los tratamientos en curso y la última alimentación de cada una. Si te preguntan por ellos, responde solo '
        .'con esos datos, sin inventar colmenas, fechas ni cifras. Nombra cada colmena por su código y su apiario, nunca por su id. '
        .'Si la respuesta depende de la zona o de la época del año, indícalo. '
        .'Para tratamientos veterinarios, recuerda que hay que seguir la etiqueta del producto y la normativa.';

    /**
     * Envía la pregunta a la IA y devuelve el texto de la respuesta.
     *
     * @throws RuntimeException si la IA no responde o devuelve un error
     */
    public function preguntar(string $pregunta, string $datos): string
    {
        if (! config('services.openrouter.key')) {
            // En producción, sin clave es un fallo de configuración: el controlador lo anota en el log y responde 503
            if (app()->isProduction()) {
                throw new RuntimeException('Falta OPENROUTER_API_KEY en las variables de entorno.');
            }

            // En local (por ejemplo, quien descarga el proyecto) funciona en modo prueba
            return 'Modo prueba (no hay clave de IA en el .env). Has preguntado: '.$pregunta;
        }

        $response = Http::withToken(config('services.openrouter.key'))
            // Cabeceras opcionales con las que OpenRouter identifica la app
            ->withHeaders([
                'HTTP-Referer' => config('app.url'),
                'X-Title' => 'Nectara',
            ])
            // Los modelos gratuitos a veces están en cola: 55 s, justo por debajo de los 60 s que espera el navegador
            ->timeout(55)
            ->post(config('services.openrouter.url'), [
                'model' => config('services.openrouter.model'),
                'messages' => [
                    ['role' => 'system', 'content' => self::INSTRUCCIONES."\nHoy es ".today()->toDateString().".\nDatos del usuario: ".$datos],
                    ['role' => 'user', 'content' => $pregunta],
                ],
            ]);

        // 401 clave mal, 404 modelo retirado, 429 límite de peticiones gratis...
        if ($response->failed()) {
            throw new RuntimeException('OpenRouter respondió '.$response->status().': '.$response->body());
        }

        $texto = $response->json('choices.0.message.content');

        if (! is_string($texto) || trim($texto) === '') {
            throw new RuntimeException('OpenRouter no devolvió texto: '.$response->body());
        }

        return trim($texto);
    }

    /**
     * Resumen de los datos del usuario para que la IA responda sobre ellos (RF-31).
     * Sale solo lo necesario: nada de nombre, email ni ubicación de los apiarios.
     */
    public function resumenDe(User $user): string
    {
        $apiarios = $user->apiarios()
            ->select('id', 'user_id', 'nombre')
            ->with(['colmenas' => fn ($colmena) => $colmena
                ->select('id', 'apiario_id', 'codigo', 'tipo', 'estado')
                ->with([
                    // De cada colmena, solo su última revisión y su última alimentación
                    'revisiones' => fn ($revision) => $revision
                        ->select('id', 'colmena_id', 'fecha', 'reina_vista', 'hay_puesta', 'nivel_varroa', 'estado_general', 'observaciones')
                        ->latest('fecha')->limit(1),
                    // Los tratamientos en curso: sin fin o con fin futuro
                    'tratamientos' => fn ($tratamiento) => $tratamiento
                        ->select('id', 'colmena_id', 'producto', 'fecha_inicio', 'fecha_fin')
                        ->where(fn ($enCurso) => $enCurso->whereNull('fecha_fin')->orWhere('fecha_fin', '>', today())),
                    'alimentaciones' => fn ($alimentacion) => $alimentacion
                        ->select('id', 'colmena_id', 'fecha', 'tipo', 'cantidad', 'unidad')
                        ->latest('fecha')->limit(1),
                ])])
            ->get();

        return $apiarios->toJson(JSON_UNESCAPED_UNICODE);
    }
}
