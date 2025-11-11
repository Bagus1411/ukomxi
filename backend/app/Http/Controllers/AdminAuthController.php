<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\PersonalAccessToken;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminAuthController extends Controller
{
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required','email'],
            'password' => ['required','string'],
        ]);

        $admin = Admin::where('email', $validated['email'])->first();
        if (!$admin || !Hash::check($validated['password'], $admin->password)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        // Issue a personal access token for admin
        $plain = Str::random(64);
        PersonalAccessToken::create([
            'tokenable_type' => Admin::class,
            'tokenable_id' => $admin->id,
            'name' => 'admin-login',
            'token' => $plain,
            'abilities' => '*',
        ]);

        return response()->json([
            'token' => $plain,
            'admin' => [
                'id' => $admin->id,
                'name' => $admin->name,
                'email' => $admin->email,
            ],
        ]);
    }

    public function me(Request $request)
    {
        $admin = Auth::guard('admin')->user();
        if (!$admin) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }
        return response()->json([
            'id' => $admin->id,
            'name' => $admin->name,
            'email' => $admin->email,
        ]);
    }

    public function logout(Request $request)
    {
        $auth = $request->header('Authorization', '');
        if (str_starts_with($auth, 'Bearer ')) {
            $token = substr($auth, 7);
            PersonalAccessToken::where('tokenable_type', Admin::class)
                ->where('token', $token)
                ->delete();
        }
        return response()->json(['message' => 'Logged out']);
    }
}
