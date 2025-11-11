<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'midtrans' => [
        'server_key' => env('MIDTRANS_SERVER_KEY'),
        'client_key' => env('MIDTRANS_CLIENT_KEY'),
        'is_production' => env('MIDTRANS_IS_PRODUCTION', false),
        // Fee configuration (percentage with minimum flat fallback)
        'fee_percent' => env('MIDTRANS_FEE_PERCENT', 2.5),
        'fee_flat' => env('MIDTRANS_FEE_FLAT', 4000),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI'),
    ],

    // Basic CAPTCHA configuration (Google reCAPTCHA v3 by default)
    // If RECAPTCHA_SECRET is empty, verification is skipped (helpful for local dev)
    // ENV variables you can set:
    // RECAPTCHA_SITE_KEY=your_site_key
    // RECAPTCHA_SECRET=your_secret_key
    // RECAPTCHA_MIN_SCORE=0.3 (v3 score threshold, default 0.3 for leniency)
    // RECAPTCHA_DISABLED=true (force disable even if keys present)
    'captcha' => [
        'site_key' => env('RECAPTCHA_SITE_KEY'),
        'secret_key' => env('RECAPTCHA_SECRET'),
        // mode: v3 or v2_checkbox; v2 renders visible challenge before OTP
        'mode' => env('RECAPTCHA_MODE', 'v3'),
        'provider' => 'google',
        'min_score' => (float) env('RECAPTCHA_MIN_SCORE', 0.3),
        // Disable CAPTCHA by default unless explicitly enabled via env
        'disabled' => (bool) env('RECAPTCHA_DISABLED', true),
    ],

];
