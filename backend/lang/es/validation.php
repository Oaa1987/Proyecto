<?php

/*
| Mensajes de validación en castellano.
| Están las reglas que usa Nectara; las que falten salen del idioma de respaldo (inglés).
*/

return [

    'accepted' => 'Tienes que aceptar :attribute.',
    'after' => 'El campo :attribute debe ser una fecha posterior a :date.',
    'after_or_equal' => 'El campo :attribute debe ser una fecha igual o posterior a :date.',
    'before' => 'El campo :attribute debe ser una fecha anterior a :date.',
    'before_or_equal' => 'El campo :attribute debe ser una fecha igual o anterior a :date.',
    'between' => [
        'array' => 'El campo :attribute debe tener entre :min y :max elementos.',
        'file' => 'El archivo :attribute debe pesar entre :min y :max kilobytes.',
        'numeric' => 'El campo :attribute debe estar entre :min y :max.',
        'string' => 'El campo :attribute debe tener entre :min y :max caracteres.',
    ],
    'boolean' => 'El campo :attribute debe ser sí o no.',
    'confirmed' => 'La confirmación de :attribute no coincide.',
    'current_password' => 'La contraseña no es correcta.',
    'date' => 'El campo :attribute debe ser una fecha válida.',
    'date_format' => 'El campo :attribute debe tener el formato :format.',
    'decimal' => 'El campo :attribute debe tener :decimal decimales.',
    'digits' => 'El campo :attribute debe tener :digits cifras.',
    'digits_between' => 'El campo :attribute debe tener entre :min y :max cifras.',
    'email' => 'El campo :attribute debe ser un email válido.',
    'enum' => 'El valor de :attribute no es válido.',
    'exists' => 'El valor de :attribute no es válido.',
    'gt' => [
        'numeric' => 'El campo :attribute debe ser mayor que :value.',
    ],
    'gte' => [
        'numeric' => 'El campo :attribute debe ser mayor o igual que :value.',
    ],
    'image' => 'El archivo :attribute debe ser una imagen.',
    'in' => 'El valor de :attribute no es válido.',
    'integer' => 'El campo :attribute debe ser un número entero.',
    'lt' => [
        'numeric' => 'El campo :attribute debe ser menor que :value.',
    ],
    'lte' => [
        'numeric' => 'El campo :attribute debe ser menor o igual que :value.',
    ],
    'max' => [
        'array' => 'El campo :attribute no puede tener más de :max elementos.',
        'file' => 'El archivo :attribute no puede pesar más de :max kilobytes.',
        'numeric' => 'El campo :attribute no puede ser mayor que :max.',
        'string' => 'El campo :attribute no puede tener más de :max caracteres.',
    ],
    'min' => [
        'array' => 'El campo :attribute debe tener al menos :min elementos.',
        'file' => 'El archivo :attribute debe pesar al menos :min kilobytes.',
        'numeric' => 'El campo :attribute debe ser al menos :min.',
        'string' => 'El campo :attribute debe tener al menos :min caracteres.',
    ],
    'numeric' => 'El campo :attribute debe ser un número.',
    'present' => 'El campo :attribute debe estar presente.',
    'regex' => 'El formato de :attribute no es válido.',
    'required' => 'El campo :attribute es obligatorio.',
    'required_if' => 'El campo :attribute es obligatorio cuando :other es :value.',
    'required_with' => 'El campo :attribute es obligatorio cuando se indica :values.',
    'same' => 'Los campos :attribute y :other deben coincidir.',
    'string' => 'El campo :attribute debe ser un texto.',
    'unique' => 'Ya existe un registro con ese :attribute.',

    /*
    | Mensajes concretos para un campo y una regla
    */

    // Regla Password::uncompromised(): la contraseña ha aparecido en una filtración (Have I Been Pwned)
    'password' => [
        'uncompromised' => 'Esta :attribute ha aparecido en una filtración de datos de otra web. Elige otra distinta.',
    ],

    'custom' => [
        'email' => [
            'unique' => 'Ya hay una cuenta con este email.',
        ],
        'password' => [
            'confirmed' => 'Las contraseñas no coinciden.',
        ],
        'acepta_privacidad' => [
            'accepted' => 'Tienes que aceptar las condiciones de uso para crear la cuenta.',
        ],
    ],

    /*
    | Nombres de los campos tal como se muestran al usuario
    */

    'attributes' => [
        'name' => 'nombre',
        'email' => 'email',
        'password' => 'contraseña',
        'acepta_privacidad' => 'las condiciones de uso',
        'ubicacion' => 'ubicación',
        'descripcion' => 'descripción',
        'codigo' => 'código',
        'fecha_alta' => 'fecha de alta',
        'anio_nacimiento' => 'año de nacimiento',
        'color_marca' => 'color de marca',
        'fecha_retirada' => 'fecha de retirada',
        'cuadros_cria' => 'cuadros de cría',
        'cuadros_miel' => 'cuadros de miel',
        'nivel_varroa' => 'nivel de varroa',
        'estado_general' => 'estado general',
        'materia_activa' => 'materia activa',
        'fecha_inicio' => 'fecha de inicio',
        'fecha_fin' => 'fecha de fin',
    ],

];
