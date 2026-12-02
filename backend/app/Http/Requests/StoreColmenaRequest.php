<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Auth\Access\Response;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreColmenaRequest extends FormRequest
{
    /**
     * Solo se añaden colmenas a apiarios propios; si es de otro, 404 (lo decide ApiarioPolicy).
     */
    public function authorize(): Response
    {
        return Gate::inspect('update', $this->route('apiario'));
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'codigo' => [
                'required', 'string', 'max:30',
                // Único entre las colmenas del mismo apiario; en una serie, los repetidos se saltan (codigos())
                Rule::when($this->integer('cantidad', 1) === 1, [
                    Rule::unique('colmenas')->where('apiario_id', $this->route('apiario')->id),
                ]),
            ],
            // Los mismos valores que el enum de la migración
            'tipo' => ['required', Rule::in(['layens', 'langstroth', 'dadant', 'perfeccion', 'otro'])],
            'fecha_alta' => ['nullable', 'date'],
            'notas' => ['nullable', 'string', 'max:2000'],
            // Cuántas se crean de una vez, numeradas desde el código (S-04, S-05...)
            'cantidad' => ['nullable', 'integer', 'min:1', 'max:50'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                // Si las reglas ya han fallado, no seguimos
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $serie = $this->serie();

                if ($serie === null) {
                    $validator->errors()->add('codigo', 'Para crear varias, el código tiene que terminar en número (por ejemplo, S-01).');

                    return;
                }

                if (collect($serie)->contains(fn (string $codigo): bool => mb_strlen($codigo) > 30)) {
                    $validator->errors()->add('codigo', 'La numeración se pasa de 30 caracteres.');

                    return;
                }

                if ($this->codigos() === []) {
                    $validator->errors()->add('codigo', 'Ya existen todas las colmenas de la '.$serie[0].' a la '.end($serie).'.');

                    return;
                }

                // Cuenta gratis: como mucho User::COLMENAS_GRATIS entre todos sus apiarios, en cualquier estado
                $user = $this->user();
                $hueco = User::COLMENAS_GRATIS - $user->colmenas()->count();

                if (! $user->esPremium() && count($this->codigos()) > $hueco) {
                    // En «cantidad»: lo que se pasa del tope es cuántas se piden, no el código
                    $validator->errors()->add('cantidad', ($hueco > 0
                        ? 'A la cuenta gratuita solo le caben '.$hueco.' colmenas más (máximo '.User::COLMENAS_GRATIS.').'
                        : 'Ya tienes las '.User::COLMENAS_GRATIS.' colmenas de la cuenta gratuita.')
                        .' Para añadir más, pide al administrador que pase tu cuenta a premium.');
                }
            },
        ];
    }

    /**
     * Los códigos que se van a crear: la serie sin los que ya existen en el apiario.
     * S-04 y 5 con S-07 ya creada → S-04, S-05, S-06, S-08.
     *
     * @return list<string>
     */
    public function codigos(): array
    {
        $serie = $this->serie() ?? [];

        // Se compara en PHP y en minúsculas: MySQL no distingue s-07 de S-07 (y SQLite, en los tests, sí)
        $ocupados = $this->route('apiario')->colmenas()
            ->pluck('codigo')->map(fn (string $codigo): string => mb_strtolower($codigo));

        return array_values(array_filter($serie, fn (string $codigo): bool => ! $ocupados->contains(mb_strtolower($codigo))));
    }

    /**
     * La serie completa, empezando por el código escrito: S-04 y 3 → S-04, S-05, S-06.
     * Se respetan los ceros de delante (S-09 → S-10). Null si piden varias y el código no acaba en número.
     *
     * @return list<string>|null
     */
    private function serie(): ?array
    {
        $codigo = $this->input('codigo');
        $cantidad = (int) ($this->input('cantidad') ?? 1);

        if ($cantidad === 1) {
            return [$codigo];
        }

        // Prefijo (lo que sea) + el número del final
        if (! preg_match('/^(.*?)(\d+)$/', $codigo, $partes)) {
            return null;
        }

        [, $prefijo, $numero] = $partes;

        return array_map(
            fn (int $siguiente): string => $prefijo.str_pad((string) $siguiente, strlen($numero), '0', STR_PAD_LEFT),
            range((int) $numero, (int) $numero + $cantidad - 1),
        );
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'codigo.unique' => 'Ya hay una colmena con ese código en este apiario.',
        ];
    }
}
