<?php

namespace App\Http\Middleware;

use App\Models\PersonalAccessToken;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class TokenAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        $auth = $request->header('Authorization', '');
        if (str_starts_with($auth, 'Bearer ')) {
            $token = substr($auth, 7);
            if ($token) {
                $record = PersonalAccessToken::where('token', $token)->first();
                if ($record && (!$record->expires_at || $record->expires_at->isFuture())) {
                    // Resolve the underlying authenticatable model dynamically (User or Admin)
                    $class = $record->tokenable_type;
                    if (class_exists($class)) {
                        $model = $class::find($record->tokenable_id);
                        if ($model) {
                            Auth::login($model); // login with resolved model instance
                        }
                    }
                }
            }
        }

        return $next($request);
    }
}
