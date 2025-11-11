<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Admin;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('ADMIN_EMAIL', 'admin@example.com');
        $password = env('ADMIN_PASSWORD', 'secret');
        $name = env('ADMIN_NAME', 'Super Admin');

        Admin::firstOrCreate([
            'email' => $email,
        ], [
            'name' => $name,
            'password' => Hash::make($password),
        ]);
    }
}
