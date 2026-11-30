<?php

namespace Database\Seeders;

use App\Models\Settings;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/** Port of prisma/seed.ts. Creates the owner and salesperson from .env. Both must change their password at first login. */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['OWNER', env('SEED_OWNER_USERNAME'), env('SEED_OWNER_PASSWORD'), 'Owner'],
            ['SALESPERSON', env('SEED_SALES_USERNAME'), env('SEED_SALES_PASSWORD'), 'Salesperson'],
        ] as [$role, $username, $password, $name]) {
            if (! $username || ! $password) {
                throw new \RuntimeException("Missing SEED_* values for {$role} in .env");
            }
            User::firstOrCreate(
                ['username' => strtolower($username)],
                ['name' => $name, 'role' => $role, 'password' => Hash::make($password), 'must_change_password' => true, 'active' => true],
            );
        }
        Settings::current();
        $this->command?->info('Seeded owner, salesperson and settings.');
    }
}
