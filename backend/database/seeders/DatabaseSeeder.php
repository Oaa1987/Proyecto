<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Datos de ejemplo (los mismos que docs/bd/apiarios.sql).
     * Se crean de padre a hijo y cada paso guarda el id que necesita el siguiente.
     * Usuario de prueba: demo@nectara.test / demo1234
     */
    public function run(): void
    {
        // Las tablas sin modelo no rellenan created_at/updated_at solas
        $fechas = ['created_at' => now(), 'updated_at' => now()];

        // El modelo User cifra la contraseña solo (cast 'hashed')
        $demo = User::create([
            // Nombre claramente ficticio: el panel saluda por la primera palabra ("Buenas tardes, Apicultora")
            'name' => 'Cuenta Demostración',
            'email' => 'demo@nectara.test',
            'password' => 'demo1234',
        ]);
        // Premium: la demo enseña la app entera, sin los topes de la cuenta gratuita.
        // Email ya confirmado: una dirección .test no recibe correo.
        // forceFill porque no están en $fillable (nadie puede hacerse premium desde un formulario)
        $demo->forceFill(['plan' => 'premium', 'email_verified_at' => now()])->save();

        // La relación apiarios() rellena el user_id y devuelve el apiario creado
        $souto = $demo->apiarios()->create([
            'nombre' => 'Apiario do Souto',
            'ubicacion' => 'Ribeira Sacra',
            'descripcion' => 'Zona de castaños, orientado al sur',
        ]);
        $serra = $demo->apiarios()->create([
            'nombre' => 'Apiario da Serra',
            'ubicacion' => 'Serra do Courel',
            'descripcion' => 'Zona de brezo, altitud media',
        ]);

        // insertGetId inserta una fila y devuelve su id, que usan reinas, revisiones...
        $s01 = DB::table('colmenas')->insertGetId([
            'apiario_id' => $souto->id, 'codigo' => 'S-01', 'tipo' => 'langstroth',
            'estado' => 'activa', 'fecha_alta' => '2025-04-10', ...$fechas,
        ]);
        $s02 = DB::table('colmenas')->insertGetId([
            'apiario_id' => $souto->id, 'codigo' => 'S-02', 'tipo' => 'langstroth',
            'estado' => 'activa', 'fecha_alta' => '2025-04-10', ...$fechas,
        ]);
        $s03 = DB::table('colmenas')->insertGetId([
            'apiario_id' => $souto->id, 'codigo' => 'S-03', 'tipo' => 'layens',
            'estado' => 'huerfana', 'fecha_alta' => '2025-05-02', 'notas' => 'Sin reina desde septiembre', ...$fechas,
        ]);
        $c01 = DB::table('colmenas')->insertGetId([
            'apiario_id' => $serra->id, 'codigo' => 'C-01', 'tipo' => 'dadant',
            'estado' => 'activa', 'fecha_alta' => '2024-06-15', ...$fechas,
        ]);
        DB::table('colmenas')->insert([
            'apiario_id' => $serra->id, 'codigo' => 'C-02', 'tipo' => 'dadant',
            'estado' => 'muerta', 'fecha_alta' => '2024-06-15', 'notas' => 'Perdida en invierno', ...$fechas,
        ]);

        // De aquí en adelante nadie necesita el id, así que basta con insert().
        // Con varias filas a la vez, todas deben tener las mismas columnas
        DB::table('reinas')->insert([
            ['colmena_id' => $s01, 'anio_nacimiento' => 2025, 'marcada' => true, 'color_marca' => 'azul', 'origen' => 'comprada', ...$fechas],
            ['colmena_id' => $s02, 'anio_nacimiento' => 2024, 'marcada' => true, 'color_marca' => 'verde', 'origen' => 'propia', ...$fechas],
            ['colmena_id' => $c01, 'anio_nacimiento' => 2023, 'marcada' => false, 'color_marca' => null, 'origen' => 'enjambre', ...$fechas],
        ]);

        DB::table('revisiones')->insert([
            ['colmena_id' => $s01, 'fecha' => '2026-09-05', 'reina_vista' => true, 'hay_puesta' => true, 'cuadros_cria' => 5, 'cuadros_miel' => 4,
                'nivel_varroa' => 'bajo', 'temperamento' => 'tranquila', 'estado_general' => 'bueno', 'observaciones' => null, ...$fechas],
            ['colmena_id' => $s01, 'fecha' => '2026-10-10', 'reina_vista' => true, 'hay_puesta' => true, 'cuadros_cria' => 4, 'cuadros_miel' => 5,
                'nivel_varroa' => 'medio', 'temperamento' => 'tranquila', 'estado_general' => 'bueno', 'observaciones' => 'Preparar invernada', ...$fechas],
            ['colmena_id' => $s02, 'fecha' => '2026-10-10', 'reina_vista' => false, 'hay_puesta' => true, 'cuadros_cria' => 3, 'cuadros_miel' => 3,
                'nivel_varroa' => 'alto', 'temperamento' => 'normal', 'estado_general' => 'regular', 'observaciones' => 'Tratar varroa cuanto antes', ...$fechas],
            ['colmena_id' => $s03, 'fecha' => '2026-10-12', 'reina_vista' => false, 'hay_puesta' => false, 'cuadros_cria' => 0, 'cuadros_miel' => 2,
                'nivel_varroa' => 'medio', 'temperamento' => 'agresiva', 'estado_general' => 'malo', 'observaciones' => 'Huérfana, valorar unir con S-01', ...$fechas],
            ['colmena_id' => $c01, 'fecha' => '2026-10-15', 'reina_vista' => true, 'hay_puesta' => true, 'cuadros_cria' => 6, 'cuadros_miel' => 6,
                'nivel_varroa' => 'bajo', 'temperamento' => 'normal', 'estado_general' => 'bueno', 'observaciones' => null, ...$fechas],
        ]);

        DB::table('tratamientos')->insert([
            ['colmena_id' => $s01, 'producto' => 'Apivar', 'materia_activa' => 'amitraz', 'motivo' => 'varroa', 'dosis' => '2 tiras',
                'fecha_inicio' => '2026-08-20', 'fecha_fin' => '2026-10-01', 'observaciones' => null, ...$fechas],
            ['colmena_id' => $s02, 'producto' => 'Ácido oxálico', 'materia_activa' => 'ácido oxálico', 'motivo' => 'varroa', 'dosis' => '5 ml/calle',
                'fecha_inicio' => '2026-10-12', 'fecha_fin' => null, 'observaciones' => 'Tratamiento en curso', ...$fechas],
        ]);

        DB::table('alimentaciones')->insert([
            ['colmena_id' => $s01, 'fecha' => '2026-10-10', 'tipo' => 'jarabe_2_1', 'cantidad' => 2.00, 'unidad' => 'l', 'observaciones' => 'Refuerzo de otoño', ...$fechas],
            ['colmena_id' => $s03, 'fecha' => '2026-10-12', 'tipo' => 'candy', 'cantidad' => 1.00, 'unidad' => 'kg', 'observaciones' => null, ...$fechas],
            ['colmena_id' => $c01, 'fecha' => '2026-10-15', 'tipo' => 'jarabe_2_1', 'cantidad' => 3.00, 'unidad' => 'l', 'observaciones' => null, ...$fechas],
        ]);
    }
}
