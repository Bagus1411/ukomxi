<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\VerifyOtpRequest;
use App\Http\Requests\EmailRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class AuthController extends Controller
{
    /**
     * Verify a CAPTCHA token (Google reCAPTCHA v3 or v2 checkbox) if configured.
     * Returns JSON error on failure. Skips verification if disabled or secret missing.
     */
    private function verifyCaptcha(Request $request, string $expectedAction): ?\Illuminate\Http\JsonResponse
    {
        // Global kill-switch: skip CAPTCHA entirely unless explicitly enabled
        if (env('RECAPTCHA_DISABLED', true)) {
            return null;
        }
        $cfg = config('services.captcha');
        if (!$cfg || ($cfg['disabled'] ?? false) || empty($cfg['secret_key'])) {
            return null; // disabled or no secret -> skip
        }
        $mode = $cfg['mode'] ?? 'v3';
        $token = $request->input('captcha_token');
        if (!$token) {
            return response()->json(['message' => 'captcha_token missing'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        // Common verification endpoint for both v2 & v3
        try {
            $resp = \Illuminate\Support\Facades\Http::asForm()->post('https://www.google.com/recaptcha/api/siteverify', [
                'secret' => $cfg['secret_key'],
                'response' => $token,
            ]);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Captcha verification error'], Response::HTTP_BAD_GATEWAY);
        }
        if (!$resp->ok()) {
            return response()->json(['message' => 'Captcha request failed'], Response::HTTP_BAD_GATEWAY);
        }
        $data = $resp->json();
        if (empty($data['success'])) {
            return response()->json(['message' => 'Captcha failed'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        if ($mode === 'v3') {
            // Validate score & action
            $score = (float) ($data['score'] ?? 0);
            $action = $data['action'] ?? null;
            $minScore = (float) ($cfg['min_score'] ?? 0.3);
            if ($score < $minScore) {
                return response()->json(['message' => 'Captcha score too low'], Response::HTTP_UNPROCESSABLE_ENTITY);
            }
            if ($action && $action !== $expectedAction) {
                return response()->json(['message' => 'Captcha action mismatch'], Response::HTTP_UNPROCESSABLE_ENTITY);
            }
        }
        // v2 checkbox has no score/action requirements
        return null;
    }
    private function otpKey(string $email, string $context): string
    {
        return 'otp:'.$context.':'.sha1(strtolower($email));
    }

    private function sendOtp(string $email, string $context): string
    {
        $code = (string) random_int(100000, 999999);
        Cache::put($this->otpKey($email, $context), $code, now()->addMinutes(10));
        try {
            Mail::raw("Your verification code is: {$code}", function ($message) use ($email) {
                $message->to($email)->subject('Your OTP Code');
                if (config('mail.from.address')) {
                    $message->from(config('mail.from.address'), config('mail.from.name'));
                }
            });
        } catch (\Throwable $e) {
            Log::info('OTP code for '.$email.' ('.$context.'): '.$code);
        }
        return $code;
    }

    public function register(RegisterRequest $request)
    {
        if ($fail = $this->verifyCaptcha($request, 'register')) return $fail;
        $data = $request->validated();
        $email = strtolower($data['email']);

        $user = User::where('email', $email)->first();
        if (!$user) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $email,
                'password' => Hash::make($data['password']),
                'phone' => $data['phone'] ?? null,
                'birthdate' => $data['birthdate'] ?? null,
            ]);
        } else {
            // Refresh profile fields if re-attempting registration flow
            $user->fill([
                'name' => $data['name'],
                'phone' => $data['phone'] ?? $user->phone,
                'birthdate' => $data['birthdate'] ?? $user->birthdate,
            ]);
            $user->save();
        }

        $code = $this->sendOtp($user->email, 'register');
        $payload = ['status' => 'otp_sent'];
        if (env('AUTH_RETURN_OTP_DEBUG', false)) {
            $payload['dev_otp'] = $code;
            $payload['email'] = $user->email;
        }
        return response()->json($payload);
    }

    public function verifyRegister(VerifyOtpRequest $request)
    {
        $data = $request->validated();
        $email = strtolower($data['email']);
        $cached = Cache::get($this->otpKey($email, 'register'));
        if (!$cached || $cached !== $data['code']) {
            return response()->json(['message' => 'Invalid or expired code'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        Cache::forget($this->otpKey($email, 'register'));

        $user = User::where('email', $email)->firstOrFail();
        if (is_null($user->email_verified_at)) {
            $user->email_verified_at = now();
            $user->save();
        }
        // If phone present and not verified, send phone OTP and instruct client to verify phone next
        if ($user->phone && is_null($user->phone_verified_at)) {
            $phoneDigits = preg_replace('/\D+/', '', $user->phone);
            $phoneCode = (string) random_int(100000, 999999);
            Cache::put($this->otpKey($email, 'phone:'.$phoneDigits), $phoneCode, now()->addMinutes(10));
            try {
                Mail::raw("Your phone verification code is: {$phoneCode}", function ($message) use ($user) {
                    $message->to($user->email)->subject('Your Phone OTP Code');
                    if (config('mail.from.address')) {
                        $message->from(config('mail.from.address'), config('mail.from.name'));
                    }
                });
            } catch (\Throwable $e) {
                Log::info('Phone OTP for '.$user->email.' / '.$user->phone.': '.$phoneCode);
            }
            $resp = ['status' => 'phone_otp_required', 'email' => $user->email, 'phone' => $user->phone];
            if (env('AUTH_RETURN_OTP_DEBUG', false)) {
                $resp['dev_otp'] = $phoneCode;
            }
            return response()->json($resp);
        }

        // Issue custom personal access token
        $token = bin2hex(random_bytes(32));
        \App\Models\PersonalAccessToken::create([
            'tokenable_type' => User::class,
            'tokenable_id' => $user->id,
            'name' => 'web',
            'token' => $token,
        ]);

        return response()->json(['status' => 'verified', 'token' => $token, 'user' => $user]);
    }

    public function phoneRequest(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'phone' => 'required|string|min:6',
        ]);
        $email = strtolower($data['email']);
        $user = User::where('email', $email)->first();
        if (!$user) return response()->json(['message' => 'User not found'], 404);
        $user->phone = $data['phone'];
        $user->save();
        $digits = preg_replace('/\D+/', '', $data['phone']);
        $code = (string) random_int(100000, 999999);
        Cache::put($this->otpKey($email, 'phone:'.$digits), $code, now()->addMinutes(10));
        try {
            Mail::raw("Your phone verification code is: {$code}", function ($message) use ($email) {
                $message->to($email)->subject('Your Phone OTP Code');
                if (config('mail.from.address')) {
                    $message->from(config('mail.from.address'), config('mail.from.name'));
                }
            });
        } catch (\Throwable $e) {
            Log::info('Phone OTP for '.$email.' / '.$digits.': '.$code);
        }
        $resp = ['status' => 'otp_sent'];
        if (env('AUTH_RETURN_OTP_DEBUG', false)) {
            $resp['dev_otp'] = $code;
            $resp['email'] = $email;
        }
        return response()->json($resp);
    }

    public function phoneVerify(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'phone' => 'required|string|min:6',
            'code' => 'required|string|min:4|max:6',
        ]);
        $email = strtolower($data['email']);
        $digits = preg_replace('/\D+/', '', $data['phone']);
        $cached = Cache::get($this->otpKey($email, 'phone:'.$digits));
        if (!$cached || $cached !== $data['code']) {
            return response()->json(['message' => 'Invalid or expired code'], 422);
        }
        Cache::forget($this->otpKey($email, 'phone:'.$digits));
        $user = User::where('email', $email)->firstOrFail();
        $user->phone = $data['phone'];
        $user->phone_verified_at = now();
        $user->save();

        // Issue token now that both email (already verified) and phone are verified
        $token = bin2hex(random_bytes(32));
        \App\Models\PersonalAccessToken::create([
            'tokenable_type' => User::class,
            'tokenable_id' => $user->id,
            'name' => 'web',
            'token' => $token,
        ]);
        return response()->json(['status' => 'verified', 'token' => $token, 'user' => $user]);
    }

    public function login(LoginRequest $request)
    {
        if ($fail = $this->verifyCaptcha($request, 'login')) return $fail;
        $data = $request->validated();

        $user = User::where('email', strtolower($data['email']))->first();
        if (!$user || !Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => ['The provided credentials are incorrect.']]);
        }

        $code = $this->sendOtp($user->email, 'login');
        $payload = ['status' => 'otp_sent'];
        if (env('AUTH_RETURN_OTP_DEBUG', false)) {
            $payload['dev_otp'] = $code;
            $payload['email'] = $user->email;
        }
        return response()->json($payload);
    }

    public function loginRequest(EmailRequest $request)
    {
        // optional: do not require captcha for resend to avoid locking user out
        $data = $request->validated();
        $code = $this->sendOtp($data['email'], 'login');
        $payload = ['status' => 'otp_sent'];
        if (env('AUTH_RETURN_OTP_DEBUG', false)) {
            $payload['dev_otp'] = $code;
            $payload['email'] = strtolower($data['email']);
        }
        return response()->json($payload);
    }

    public function verifyLogin(VerifyOtpRequest $request)
    {
        $data = $request->validated();
        $email = strtolower($data['email']);
        $cached = Cache::get($this->otpKey($email, 'login'));
        if (!$cached || $cached !== $data['code']) {
            return response()->json(['message' => 'Invalid or expired code'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        Cache::forget($this->otpKey($email, 'login'));

        $user = User::where('email', $email)->firstOrFail();

            // Issue custom personal access token
            $token = bin2hex(random_bytes(32));
            \App\Models\PersonalAccessToken::create([
                'tokenable_type' => User::class,
                'tokenable_id' => $user->id,
                'name' => 'web',
                'token' => $token,
            ]);

            return response()->json(['status' => 'verified', 'token' => $token, 'user' => $user]);
    }

    /**
     * Forgot password: request OTP (works for existing user regardless of provider)
     */
    public function forgotRequest(EmailRequest $request)
    {
        // No captcha on forgot to reduce friction; could add if abuse is detected
        $data = $request->validated();
        $email = strtolower($data['email']);
        // We send OTP even if user does not exist (do not leak existence)
        $code = $this->sendOtp($email, 'forgot');
        $payload = ['status' => 'otp_sent'];
        if (env('AUTH_RETURN_OTP_DEBUG', false)) {
            $payload['dev_otp'] = $code;
            $payload['email'] = $email;
        }
        return response()->json($payload);
    }

    /**
     * Forgot password verify: submit OTP + new password fields. If user is Google-only (password null) allow setting one.
     * Auto logs in (issues token) after success.
     */
    public function forgotVerify(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'code' => 'required|string|min:4|max:6',
            'password' => 'required|string|min:8|confirmed', // expects password_confirmation
            'password_confirmation' => 'required|string|min:8',
        ]);

        $email = strtolower($data['email']);
        $cached = Cache::get($this->otpKey($email, 'forgot'));
        if (!$cached || $cached !== $data['code']) {
            return response()->json(['message' => 'Invalid or expired code'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        Cache::forget($this->otpKey($email, 'forgot'));

        $user = User::where('email', $email)->first();
        if (!$user) {
            // Optionally create account? For now: reject unknown email to prevent silent account creation.
            return response()->json(['message' => 'Account not found'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        // Update password (enable password login for Google-only accounts as well)
        $user->password = Hash::make($data['password']);
        if (is_null($user->email_verified_at)) {
            $user->email_verified_at = now();
        }
        $user->save();

        // Issue token
        $token = bin2hex(random_bytes(32));
        \App\Models\PersonalAccessToken::create([
            'tokenable_type' => User::class,
            'tokenable_id' => $user->id,
            'name' => 'web',
            'token' => $token,
        ]);

        return response()->json([
            'status' => 'password_reset',
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function registerRequest(EmailRequest $request)
    {
        // Optional: Could require captcha here if abuse occurs
        $data = $request->validated();
        $code = $this->sendOtp($data['email'], 'register');
        $payload = ['status' => 'otp_sent'];
        if (env('AUTH_RETURN_OTP_DEBUG', false)) {
            $payload['dev_otp'] = $code;
            $payload['email'] = strtolower($data['email']);
        }
        return response()->json($payload);
    }

    public function me(Request $request)
    {
        return response()->json($request->user());
    }

    public function logout(Request $request)
    {
        $user = $request->user();
            // Delete current token
            $auth = $request->header('Authorization', '');
            if (str_starts_with($auth, 'Bearer ')) {
                $token = substr($auth, 7);
                \App\Models\PersonalAccessToken::where('token', $token)->delete();
            }
        return response()->json(['status' => 'ok']);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:50',
            'birthdate' => 'nullable|date',
            'avatar' => 'nullable|string|max:2048',
        ]);

        $user->fill($data);
        $user->save();

        return response()->json($user);
    }

    // Public config for frontend to consume (e.g., Google client id)
    public function config()
    {
        return response()->json([
            'google_client_id' => config('services.google.client_id'),
            'captcha_site_key' => config('services.captcha.site_key'),
            'captcha_mode' => config('services.captcha.mode'),
        ]);
    }
}
