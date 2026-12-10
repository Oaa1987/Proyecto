<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    // IA del asistente. La clave solo vive en el .env del backend, nunca en el frontend
    'openrouter' => [
        'key' => env('OPENROUTER_API_KEY'),
        // Claude Haiku 5.5 (Anthropic): responde dentro del límite de 19 s de Laravel Cloud
        'model' => env('OPENROUTER_MODEL', 'anthropic/claude-haiku-5.5'),
        'url' => 'https://openrouter.ai/api/v1/chat/completions',
    ],

];
