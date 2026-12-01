<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePlanRequest extends FormRequest
{
    /**
     * El plan solo lo tienen los apicultores: ni la cuenta propia del admin ni la de otro admin. Si no, 403.
     */
    public function authorize(): bool
    {
        return $this->route('user')->rol === 'apicultor';
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'plan' => ['required', Rule::in(['gratis', 'premium'])],
        ];
    }
}
