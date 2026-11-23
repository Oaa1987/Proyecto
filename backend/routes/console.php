<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Cada día borra los tokens de Sanctum que caducaron hace más de 24 h (las sesiones de 8 h y 30 días)
Schedule::command('sanctum:prune-expired --hours=24')->daily();

// Cada lunes a las 7:00 (hora de Madrid, la de config/app.php), MaIA prepara las tareas de la semana
// a quien tiene encendido el interruptor en la página de MaIA
Schedule::command('tareas:semanales')->weeklyOn(1, '7:00');

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
