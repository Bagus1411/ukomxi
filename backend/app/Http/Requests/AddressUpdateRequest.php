<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Support\Regions;

class AddressUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'label' => 'nullable|string|max:100',
            'name' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:50',
            'line1' => 'nullable|string|max:255',
            'line2' => 'nullable|string|max:255',
            'province' => 'sometimes|required|string|in:'.implode(',', Regions::provinces()),
            'city' => ['sometimes','required','string','max:120', function($attr,$value,$fail){
                $prov = request('province') ?? request()->route('address')->province ?? null;
                if (!$prov || !Regions::exists($prov, $value)) {
                    $fail('City not valid for selected province.');
                }
            }],
            'state' => 'nullable|string|max:120',
            'postal_code' => 'nullable|string|max:30',
            'country' => 'nullable|string|max:2',
            'is_default' => 'boolean',
        ];
    }
}
