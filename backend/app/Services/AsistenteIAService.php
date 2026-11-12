<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

// Habla con la IA a través de OpenRouter. Va aparte del controlador para que, si cambiamos
// de proveedor, solo haya que tocar este archivo
class AsistenteIAService
{
    // Instrucciones fijas que recibe la IA antes de cada pregunta
    private const INSTRUCCIONES = 'Eres el asistente de Nectara, una aplicación para apicultores. '
        .'Responde siempre en español, de forma clara y breve (como mucho unos pocos párrafos). '
        .'Escribe en texto plano, sin Markdown: nada de asteriscos ni almohadillas; para resaltar algo usa comillas. '
        .'Solo respondes dudas de apicultura; si te preguntan otra cosa, dilo amablemente. '
        .'No tienes acceso a los datos del usuario (sus apiarios, colmenas o revisiones): si te los piden, '
        .'di que aún no puedes consultarlos y no inventes cifras. '
        .'Si la respuesta depende de la zona o de la época del año, indícalo. '
        .'Para tratamientos veterinarios, recuerda que hay que seguir la etiqueta del producto y la normativa.';

    /**
     * Envía la pregunta a la IA y devuelve el texto de la respuesta.
     *
     * @throws RuntimeException si la IA no responde o devuelve un error
     */
    public function preguntar(string $pregunta): string
    {
        // Sin clave en el .env (por ejemplo, quien descarga el proyecto) funciona en modo prueba
        if (! config('services.openrouter.key')) {
            return 'Modo prueba (no hay clave de IA en el .env). Has preguntado: '.$pregunta;
        }

        $response = Http::withToken(config('services.openrouter.key'))
            // Cabeceras opcionales con las que OpenRouter identifica la app
            ->withHeaders([
                'HTTP-Referer' => config('app.url'),
                'X-Title' => 'Nectara',
            ])
            ->timeout(30)
            ->post(config('services.openrouter.url'), [
                'model' => config('services.openrouter.model'),
                'messages' => [
                    ['role' => 'system', 'content' => self::INSTRUCCIONES],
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

        // La página muestra texto plano: si aun así llega una **negrita** de Markdown, la pasamos a "comillas"
        return trim(str_replace('**', '"', $texto));
    }
}
