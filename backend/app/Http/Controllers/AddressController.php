<?php

namespace App\Http\Controllers;

use App\Http\Requests\AddressStoreRequest;
use App\Http\Requests\AddressUpdateRequest;
use App\Models\Address;
use Illuminate\Http\Request;

class AddressController extends Controller
{
    public function index(Request $request)
    {
        return $request->user()->addresses()->orderByDesc('is_default')->orderBy('id')->get();
    }

    public function store(AddressStoreRequest $request)
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        if (!empty($data['is_default'])) {
            // unset previous defaults
            Address::where('user_id', $data['user_id'])->update(['is_default' => false]);
        }
        // normalize country default and legacy state
        $data['country'] = $data['country'] ?? 'ID';
        if (!empty($data['province'])) {
            // keep state column for backward compatibility
            $data['state'] = $data['province'];
        }
        $address = Address::create($data);
        return response()->json($address, 201);
    }

    public function update(AddressUpdateRequest $request, Address $address)
    {
        $this->authorizeAddress($request, $address);
        $data = $request->validated();
        if (!empty($data['is_default'])) {
            Address::where('user_id', $address->user_id)->update(['is_default' => false]);
        }
        $data['country'] = $data['country'] ?? $address->country ?? 'ID';
        if (!empty($data['province'])) {
            $data['state'] = $data['province'];
        }
        $address->update($data);
        return response()->json($address);
    }

    public function destroy(Request $request, Address $address)
    {
        $this->authorizeAddress($request, $address);
        $address->delete();
        return response()->json(['status' => 'ok']);
    }

    private function authorizeAddress(Request $request, Address $address): void
    {
        abort_if($address->user_id !== $request->user()->id, 403, 'Forbidden');
    }
}
