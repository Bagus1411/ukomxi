<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class OtpController extends Controller
{
    public function requestOtp(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
        ]);

        $email = strtolower($data['email']);
        $code = (string) random_int(100000, 999999);
        $ttl = now()->addMinutes(10);

        Cache::put($this->cacheKey($email), $code, $ttl);

        try {
            Mail::raw("Your verification code is: {$code}", function ($message) use ($email) {
                $message->to($email)->subject('Your OTP Code');
            });
        } catch (\Throwable $e) {
            // Mail may not be configured in local; log for testing
            Log::info('OTP code for '.$email.': '.$code);
        }

        return response()->json(['status' => 'ok']);
    }

    public function verifyOtp(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'code' => 'required|string|min:4|max:6',
        ]);

        $email = strtolower($data['email']);
        $cached = Cache::get($this->cacheKey($email));

        if (!$cached || $cached !== $data['code']) {
            return response()->json(['message' => 'Invalid or expired code'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        Cache::forget($this->cacheKey($email));

        // In a real flow, you would mark the user as verified/authenticated here
        return response()->json(['status' => 'verified']);
    }

    private function cacheKey(string $email): string
    {
        return 'otp:'.sha1($email);
    }
}
