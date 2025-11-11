<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Redirect;
// use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    public function redirect()
    {
    // If Socialite is available, uncomment the following line and remove the JSON response.
    // return Socialite::driver('google')->redirect();
    return response()->json(['message' => 'Google OAuth is not configured on this installation.'], 501);
    }

    public function callback(Request $request)
    {
        return response()->json(['message' => 'Google OAuth is not configured on this installation.'], 501);
    }

    public function idToken(Request $request)
    {
        $data = $request->validate([
            'id_token' => 'required|string',
            'captcha_token' => 'nullable|string',
        ]);

        // CAPTCHA check (optional if disabled) - supports v3 and v2 checkbox
        $cfg = config('services.captcha');
        if ($cfg && !($cfg['disabled'] ?? false) && !empty($cfg['secret_key'])) {
            $token = $data['captcha_token'] ?? null;
            if (!$token) {
                return response()->json(['message' => 'captcha_token missing'], 422);
            }
            try {
                $respCheck = \Illuminate\Support\Facades\Http::asForm()->post('https://www.google.com/recaptcha/api/siteverify', [
                    'secret' => $cfg['secret_key'],
                    'response' => $token,
                ]);
                if (!$respCheck->ok()) {
                    return response()->json(['message' => 'Captcha request failed'], 502);
                }
                $c = $respCheck->json();
                if (!(bool)($c['success'] ?? false)) {
                    return response()->json(['message' => 'Captcha failed'], 422);
                }
                $mode = $cfg['mode'] ?? 'v3';
                if ($mode === 'v3') {
                    $score = (float) ($c['score'] ?? 0);
                    if ($score < (float) ($cfg['min_score'] ?? 0.3)) {
                        return response()->json(['message' => 'Captcha score too low'], 422);
                    }
                }
            } catch (\Throwable $e) {
                return response()->json(['message' => 'Captcha verification error'], 502);
            }
        }

        // Verify ID token with Google tokeninfo endpoint
        $resp = Http::get('https://oauth2.googleapis.com/tokeninfo', [
            'id_token' => $data['id_token'],
        ]);
        if (!$resp->ok()) {
            return response()->json(['message' => 'Invalid Google token'], 422);
        }

        $payload = $resp->json();
        // Basic checks
        $aud = $payload['aud'] ?? null;
        $email = strtolower($payload['email'] ?? '');
        $emailVerified = ($payload['email_verified'] ?? 'false') === 'true';
        $clientId = config('services.google.client_id');
        if (!$aud || !$clientId || !hash_equals($clientId, $aud)) {
            return response()->json(['message' => 'Audience mismatch'], 422);
        }
        if (!$email) {
            return response()->json(['message' => 'Email missing in token'], 422);
        }

        // Create or update user
        $user = User::where('email', $email)->first();
        if (!$user) {
            $user = User::create([
                'name' => $payload['name'] ?? 'Google User',
                'email' => $email,
                'password' => bin2hex(random_bytes(16)),
                'email_verified_at' => $emailVerified ? now() : null,
                'provider' => 'google',
                'provider_id' => $payload['sub'] ?? null,
                'avatar' => $payload['picture'] ?? null,
            ]);
        } else {
            $user->forceFill([
                'provider' => $user->provider ?: 'google',
                'provider_id' => $user->provider_id ?: ($payload['sub'] ?? null),
                'avatar' => $payload['picture'] ?? $user->avatar,
                'email_verified_at' => $user->email_verified_at ?: ($emailVerified ? now() : null),
            ])->save();
        }

        // Send OTP for Google flow (2-step)
        $code = (string) random_int(100000, 999999);
        Cache::put($this->otpKey($email), $code, now()->addMinutes(10));
        try {
            Mail::raw("Your verification code is: {$code}", function ($message) use ($email) {
                $message->to($email)->subject('Your OTP Code');
                if (config('mail.from.address')) {
                    $message->from(config('mail.from.address'), config('mail.from.name'));
                }
            });
        } catch (\Throwable $e) {
            Log::info('OTP code for '.$email.' (google): '.$code);
        }
        $payload = ['status' => 'otp_sent', 'email' => $email];
        if (env('AUTH_RETURN_OTP_DEBUG', false)) {
            $payload['dev_otp'] = $code;
        }
        return response()->json($payload);
    }

    public function requestOtp(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
        ]);
        $email = strtolower($data['email']);
        $code = (string) random_int(100000, 999999);
        Cache::put($this->otpKey($email), $code, now()->addMinutes(10));
        try {
            Mail::raw("Your verification code is: {$code}", function ($message) use ($email) {
                $message->to($email)->subject('Your OTP Code');
                if (config('mail.from.address')) {
                    $message->from(config('mail.from.address'), config('mail.from.name'));
                }
            });
        } catch (\Throwable $e) {
            Log::info('OTP code for '.$email.' (google resend): '.$code);
        }
        $payload = ['status' => 'otp_sent'];
        if (env('AUTH_RETURN_OTP_DEBUG', false)) {
            $payload['dev_otp'] = $code;
            $payload['email'] = $email;
        }
        return response()->json($payload);
    }

    public function verifyOtp(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'code' => 'required|string|min:4|max:6',
        ]);
        $email = strtolower($data['email']);
        $cached = Cache::get($this->otpKey($email));
        if (!$cached || $cached !== $data['code']) {
            return response()->json(['message' => 'Invalid or expired code'], 422);
        }
        Cache::forget($this->otpKey($email));

        $user = User::where('email', $email)->first();
        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        if (is_null($user->email_verified_at)) {
            $user->email_verified_at = now();
            $user->save();
        }

        $token = bin2hex(random_bytes(32));
        \App\Models\PersonalAccessToken::create([
            'tokenable_type' => User::class,
            'tokenable_id' => $user->id,
            'name' => 'web',
            'token' => $token,
        ]);

        return response()->json(['status' => 'verified', 'token' => $token, 'user' => $user]);
    }

    private function otpKey(string $email): string
    {
        return 'otp:google:'.sha1($email);
    }
}
