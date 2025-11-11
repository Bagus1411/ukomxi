<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Hanya huruf dan spasi untuk nama lengkap (tidak boleh angka/simbol)
            'name' => [
                'required',
                'string',
                'max:255',
                'regex:/^[\pL\s]+$/u', // letters + spaces only (unicode)
            ],
            'email' => 'required|email',
            'password' => 'required|string|min:6|confirmed',
            // Nomor telepon wajib angka saja, panjang wajar 6-20 digit
            'phone' => ['required','string','regex:/^[0-9]+$/','min:6','max:20'],
            'birthdate' => 'nullable|date',
            'captcha_token' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'name.regex' => 'Nama hanya boleh berisi huruf dan spasi.',
            'phone.required' => 'Nomor telepon wajib diisi.',
            'phone.regex' => 'Nomor telepon hanya boleh berisi angka.',
            'phone.min' => 'Nomor telepon minimal 6 digit.',
            'phone.max' => 'Nomor telepon maksimal 20 digit.',
        ];
    }
}
