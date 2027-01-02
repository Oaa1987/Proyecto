<?php

namespace App\Services;

use App\Models\Tarea;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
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
        .'Solo respondes dudas de apicultura; si te preguntan otra cosa, empieza tu respuesta exactamente con '
        .'"Lo siento, pero solo puedo ayudarte con dudas de apicultura." y no contestes a lo que te han preguntado. '
        .'Al final tienes los datos del usuario en JSON: sus apiarios y colmenas, con la última revisión, '
        .'los tratamientos en curso y la última alimentación de cada una; y después, el inventario de su material guardado '
        .'(la Base: la cantidad de cada material y "minimo", la cantidad a la que quiere el aviso "Queda poco", o null si no tiene aviso). '
        .'Si te preguntan por ellos, responde solo '
        .'con esos datos, sin inventar colmenas, fechas ni cifras. Nombra cada colmena por su código y su apiario, nunca por su id. '
        .'Si la respuesta depende de la zona o de la época del año, indícalo. '
        .'Para tratamientos veterinarios, recuerda que hay que seguir la etiqueta del producto y la normativa.';

    // Para la lista de tareas la IA no conversa: devuelve solo JSON, que luego se revisa campo a campo
    private const INSTRUCCIONES_TAREAS = 'Eres MaIA, el asistente de Nectara, una aplicación para apicultores. '
        .'Propón tareas concretas de manejo apícola para el usuario, en español, a partir de su petición y de sus datos: '
        .'colmenas sin revisar desde hace tiempo, varroa alta, reina no vista o sin puesta, tratamientos que terminan, '
        .'alimentación según la época del año. Basa cada tarea en los datos; no inventes colmenas. '
        .'Responde SOLO con un array JSON, sin texto antes ni después, con como mucho '.self::MAXIMO_TAREAS.' objetos de esta forma: '
        .'{"titulo": "verbo + qué hacer, máximo 80 caracteres", "detalle": "por qué, en una frase, o null", '
        .'"fecha": "AAAA-MM-DD para cuándo, o null", "colmena_id": id numérico de la colmena de los datos, o null si es general}. '
        .'Cada tarea, de una colmena distinta: no repitas colmena_id (las generales, con null, no cuentan). '
        .'No repitas ninguna de las tareas pendientes que ya tiene, ni con otras palabras. '
        .'Si no hay nada nuevo que hacer, responde [].';

    // Para la revisión dictada tampoco conversa: convierte lo dicho en los campos de una revisión
    private const INSTRUCCIONES_REVISION = 'Eres MaIA, el asistente de Nectara, una aplicación para apicultores. '
        .'El usuario ha dictado por voz la revisión de una de sus colmenas. Conviértela en datos. '
        .'Responde SOLO con un objeto JSON, sin texto antes ni después, de esta forma: '
        .'{"colmena_id": id numérico de la colmena de los datos a la que se refiere (por su código y, si lo dice, su apiario), '
        .'o null si no la dice o hay varias con ese código; "fecha": "AAAA-MM-DD" (hoy si no dice otra); '
        .'"reina_vista": true o false; "hay_puesta": true o false; "cuadros_cria": número o null; "cuadros_miel": número o null; '
        .'"nivel_varroa": "nulo", "bajo", "medio", "alto" o null; "temperamento": "tranquila", "normal", "agresiva" o null; '
        .'"estado_general": "bueno", "regular" o "malo"; "observaciones": lo demás que haya dicho, resumido, o null}. '
        .'No inventes nada que no haya dicho: lo que no diga, null (o false en reina_vista y hay_puesta, y "bueno" en estado_general).';

    // Valores válidos de los desplegables de la revisión (los mismos que StoreRevisionRequest)
    private const VALORES_REVISION = [
        'nivel_varroa' => ['nulo', 'bajo', 'medio', 'alto'],
        'temperamento' => ['tranquila', 'normal', 'agresiva'],
    ];

    // Más tareas de golpe no se leen, y con pocas la IA contesta antes de que el nginx de Cloud corte a los 20 s
    private const MAXIMO_TAREAS = 5;

    // Tope de pendientes: más no se gestionan, y así nadie llena la base de datos ni gasta IA sin fin
    public const MAXIMO_PENDIENTES = 50;

    // Lo que se pide a MaIA cuando el usuario no escribe nada, y cada lunes en las automáticas
    public const PETICION_POR_DEFECTO = '¿Qué tareas tengo pendientes en mis colmenas para los próximos días?';

    // Cuando una cuenta gratis ha gastado sus usos de prueba (User::USOS_IA_GRATIS)
    public const MENSAJE_SIN_USOS = 'Has usado las '.User::USOS_IA_GRATIS.' consultas de prueba de MaIA. Para seguir usándola, pide al administrador que pase tu cuenta a premium.';

    /**
     * Envía la pregunta a la IA y devuelve el texto de la respuesta.
     *
     * @throws RuntimeException si la IA no responde o devuelve un error
     */
    public function preguntar(string $pregunta, string $datos): string
    {
        if ($this->enModoPrueba()) {
            // En local (por ejemplo, quien descarga el proyecto) funciona en modo prueba
            return 'Modo prueba (no hay clave de IA en el .env). Has preguntado: '.$pregunta;
        }

        return $this->llamar(self::INSTRUCCIONES, $datos, $pregunta);
    }

    /**
     * Cuántas tareas pendientes más caben antes del tope.
     */
    public function huecoParaTareas(User $user): int
    {
        return max(0, self::MAXIMO_PENDIENTES - $user->tareas()->where('hecha', false)->count());
    }

    /**
     * Pide tareas a MaIA y guarda las que caben. Lo usan el botón de la página y la tarea de cada lunes.
     * Sin hueco no llama a la IA y devuelve una lista vacía.
     *
     * @return Collection<int, Tarea>
     *
     * @throws RuntimeException si la IA no responde o no devuelve una lista JSON
     */
    public function generarTareas(User $user, string $peticion = self::PETICION_POR_DEFECTO): Collection
    {
        $hueco = $this->huecoParaTareas($user);
        if ($hueco === 0) {
            return new Collection;
        }

        // La relación pone el user_id; colmena_id ya viene comprobado por proponerTareas
        return $user->tareas()->createMany(array_slice($this->proponerTareas($peticion, $user), 0, $hueco));
    }

    /**
     * Pide a la IA una lista de tareas a partir de los datos del usuario y la devuelve ya revisada:
     * lo que no tenga título se descarta, y una colmena que no sea del usuario se queda en null.
     *
     * @return list<array{titulo: string, detalle: ?string, fecha: ?string, colmena_id: ?int}>
     *
     * @throws RuntimeException si la IA no responde o no devuelve una lista JSON
     */
    public function proponerTareas(string $peticion, User $user): array
    {
        // Solo las colmenas de este usuario son válidas, diga lo que diga la IA
        $colmenasDelUsuario = $user->colmenas()->pluck('colmenas.id')->all();

        if ($this->enModoPrueba()) {
            $propuestas = [
                ['titulo' => 'Revisar la colmena (modo prueba)', 'detalle' => 'Has pedido: '.$peticion, 'fecha' => today()->toDateString(), 'colmena_id' => $colmenasDelUsuario[0] ?? null],
                ['titulo' => 'Preparar el material para la próxima visita (modo prueba)', 'detalle' => null, 'fecha' => null, 'colmena_id' => null],
            ];
        } else {
            // Con las pendientes que ya tiene, para que no las vuelva a proponer
            $pendientes = $user->tareas()->where('hecha', false)->pluck('titulo');
            $datos = $this->resumenDe($user)."\n\nTareas pendientes que ya tiene:\n"
                .($pendientes->isEmpty() ? 'ninguna' : $pendientes->map(fn (string $titulo) => '- '.$titulo)->implode("\n"));

            $propuestas = $this->leerListaJson($this->llamar(self::INSTRUCCIONES_TAREAS, $datos, $peticion));
        }

        $tareas = [];
        $colmenasUsadas = [];
        foreach ($propuestas as $propuesta) {
            if (count($tareas) === self::MAXIMO_TAREAS) {
                break;
            }

            $titulo = is_array($propuesta) ? trim((string) ($propuesta['titulo'] ?? '')) : '';
            if ($titulo === '') {
                continue;
            }

            $fecha = $propuesta['fecha'] ?? null;
            $colmena = $propuesta['colmena_id'] ?? null;
            $detalle = trim((string) ($propuesta['detalle'] ?? ''));
            $colmenaId = is_numeric($colmena) && in_array((int) $colmena, $colmenasDelUsuario, true) ? (int) $colmena : null;

            // Una tarea por colmena: si la IA repite colmena, sobra
            if ($colmenaId !== null && in_array($colmenaId, $colmenasUsadas, true)) {
                continue;
            }
            if ($colmenaId !== null) {
                $colmenasUsadas[] = $colmenaId;
            }

            $tareas[] = [
                'titulo' => mb_substr($titulo, 0, 255),
                'detalle' => $detalle === '' ? null : mb_substr($detalle, 0, 1000),
                // Solo fechas reales con formato AAAA-MM-DD; cualquier otra cosa, sin fecha
                'fecha' => is_string($fecha) && $this->esFechaValida($fecha) ? $fecha : null,
                'colmena_id' => $colmenaId,
            ];
        }

        return $tareas;
    }

    /**
     * Convierte una revisión dictada por voz en los campos de una revisión, ya revisados: una colmena que no sea
     * del usuario se queda en null y un valor que no esté en la lista se descarta. No guarda nada: el usuario
     * confirma antes en la página.
     *
     * @return array{colmena_id: ?int, fecha: string, reina_vista: bool, hay_puesta: bool, cuadros_cria: ?int, cuadros_miel: ?int, nivel_varroa: ?string, temperamento: ?string, estado_general: string, observaciones: ?string}
     *
     * @throws RuntimeException si la IA no responde o no devuelve un objeto JSON
     */
    public function interpretarRevision(string $dictado, User $user): array
    {
        $colmenas = $user->colmenas()->with('apiario:id,nombre')->get(['colmenas.id', 'colmenas.apiario_id', 'codigo', 'estado']);

        if ($this->enModoPrueba()) {
            $propuesta = ['colmena_id' => $colmenas->first()?->id, 'reina_vista' => true, 'observaciones' => 'Modo prueba. Has dicho: '.$dictado];
        } else {
            // Solo lo necesario para reconocer la colmena: id, código, apiario y estado
            $datos = $colmenas->map(fn ($colmena) => [
                'id' => $colmena->id,
                'codigo' => $colmena->codigo,
                'apiario' => $colmena->apiario->nombre,
                'estado' => $colmena->estado,
            ])->toJson(JSON_UNESCAPED_UNICODE);

            $propuesta = $this->leerObjetoJson($this->llamar(self::INSTRUCCIONES_REVISION, $datos, $dictado));
        }

        $colmena = $propuesta['colmena_id'] ?? null;
        $fecha = $propuesta['fecha'] ?? null;
        $observaciones = trim((string) ($propuesta['observaciones'] ?? ''));

        return [
            'colmena_id' => is_numeric($colmena) && $colmenas->contains('id', (int) $colmena) ? (int) $colmena : null,
            // Una fecha real y no futura; si no, hoy
            'fecha' => is_string($fecha) && $this->esFechaValida($fecha) && $fecha <= today()->toDateString() ? $fecha : today()->toDateString(),
            'reina_vista' => ($propuesta['reina_vista'] ?? false) === true,
            'hay_puesta' => ($propuesta['hay_puesta'] ?? false) === true,
            'cuadros_cria' => $this->cuadros($propuesta['cuadros_cria'] ?? null),
            'cuadros_miel' => $this->cuadros($propuesta['cuadros_miel'] ?? null),
            'nivel_varroa' => $this->valorDeLista($propuesta['nivel_varroa'] ?? null, self::VALORES_REVISION['nivel_varroa']),
            'temperamento' => $this->valorDeLista($propuesta['temperamento'] ?? null, self::VALORES_REVISION['temperamento']),
            'estado_general' => $this->valorDeLista($propuesta['estado_general'] ?? null, ['bueno', 'regular', 'malo']) ?? 'bueno',
            'observaciones' => $observaciones === '' ? null : mb_substr($observaciones, 0, 2000),
        ];
    }

    /**
     * Número de cuadros entre 0 y 30 (como StoreRevisionRequest); cualquier otra cosa, null.
     */
    private function cuadros(mixed $valor): ?int
    {
        return is_numeric($valor) && (int) $valor == $valor && $valor >= 0 && $valor <= 30 ? (int) $valor : null;
    }

    /**
     * @param  list<string>  $validos
     */
    private function valorDeLista(mixed $valor, array $validos): ?string
    {
        return is_string($valor) && in_array(mb_strtolower($valor), $validos, true) ? mb_strtolower($valor) : null;
    }

    /**
     * Como leerListaJson, pero para un objeto: lo que va entre { y }.
     *
     * @return array<string, mixed>
     */
    private function leerObjetoJson(string $texto): array
    {
        $inicio = strpos($texto, '{');
        $fin = strrpos($texto, '}');
        $objeto = $inicio === false || $fin === false ? null : json_decode(substr($texto, $inicio, $fin - $inicio + 1), true);

        // Al log va solo la longitud: la respuesta puede repetir lo que ha dictado el usuario
        if (! is_array($objeto) || array_is_list($objeto)) {
            throw new RuntimeException('La IA no devolvió un objeto JSON de revisión ('.mb_strlen($texto).' caracteres).');
        }

        return $objeto;
    }

    /**
     * Sin clave de IA: en producción es un fallo de configuración; en local, modo prueba.
     *
     * @throws RuntimeException en producción sin clave (el controlador lo anota en el log y responde 503)
     */
    private function enModoPrueba(): bool
    {
        if (config('services.openrouter.key')) {
            return false;
        }

        if (app()->isProduction()) {
            throw new RuntimeException('Falta OPENROUTER_API_KEY en las variables de entorno.');
        }

        return true;
    }

    /**
     * La IA a veces envuelve el JSON en ```json ... ``` o añade una frase: nos quedamos con lo que va entre [ y ].
     *
     * @return array<mixed>
     */
    private function leerListaJson(string $texto): array
    {
        $inicio = strpos($texto, '[');
        $fin = strrpos($texto, ']');
        $lista = $inicio === false || $fin === false ? null : json_decode(substr($texto, $inicio, $fin - $inicio + 1), true);

        if (! is_array($lista) || ! array_is_list($lista)) {
            throw new RuntimeException('La IA no devolvió una lista JSON de tareas ('.mb_strlen($texto).' caracteres).');
        }

        return $lista;
    }

    private function esFechaValida(string $fecha): bool
    {
        $partes = explode('-', $fecha);

        return preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha) === 1 && checkdate((int) $partes[1], (int) $partes[2], (int) $partes[0]);
    }

    /**
     * Envía las instrucciones, los datos del usuario y su mensaje a OpenRouter, y devuelve el texto de la respuesta.
     *
     * @throws RuntimeException si la IA no responde o devuelve un error
     */
    private function llamar(string $instrucciones, string $datos, string $mensaje): string
    {
        $response = Http::withToken(config('services.openrouter.key'))
            // Cabeceras opcionales con las que OpenRouter identifica la app
            ->withHeaders([
                'HTTP-Referer' => config('app.url'),
                'X-Title' => 'Nectara',
            ])
            // El nginx de Laravel Cloud corta a los 20 s con un 504 (visto en sus logs el 06/12): a los 19 s cortamos
            // nosotros, así el usuario ve el mensaje de MaIA y recupera el uso.
            // En el comando de los lunes nadie espera la respuesta: ahí se le dan 3 minutos
            ->timeout(app()->runningInConsole() ? 180 : 19)
            ->post(config('services.openrouter.url'), [
                'model' => config('services.openrouter.model'),
                'messages' => [
                    ['role' => 'system', 'content' => $instrucciones."\nHoy es ".today()->toDateString().".\nDatos del usuario: ".$datos],
                    ['role' => 'user', 'content' => $mensaje],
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

    /**
     * Inventario de la Base para que la IA responda sobre el material que le queda.
     * Sin las notas: son texto libre y pueden decir dónde se guarda el material.
     */
    public function inventarioDe(User $user): string
    {
        return $user->materiales()
            ->orderBy('nombre')->orderBy('medida')
            ->get(['grupo', 'nombre', 'medida', 'cantidad', 'minimo'])
            ->toJson(JSON_UNESCAPED_UNICODE);
    }
}
