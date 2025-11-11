<?php

namespace App\Http\Middleware;

use App\Models\PersonalAccessToken;
use App\Models\Admin;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class AdminTokenAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        $auth = $request->header('Authorization', '');
        if (str_starts_with($auth, 'Bearer ')) {
            $token = substr($auth, 7);
            if ($token) {
                $record = PersonalAccessToken::where('tokenable_type', Admin::class)
                    ->where('token', $token)
                    ->first();
                if ($record && (!$record->expires_at || $record->expires_at->isFuture())) {
                    Auth::guard('admin')->loginUsingId($record->tokenable_id);
                }
            }
        }

        return $next($request);
    }
}
