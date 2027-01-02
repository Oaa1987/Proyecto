<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateAvisosBaseRequest extends FormRequest
{
    /**
     * Cada uno cambia solo su propia cuenta: basta con tener sesión.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'activos' => ['required', 'boolean'],
        ];
    }
}
