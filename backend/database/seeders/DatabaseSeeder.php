<?php

namespace Database\Seeders;

// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // \App\Models\User::factory(10)->create();

        // \App\Models\User::factory()->create([
        //     'name' => 'Test User',
        //     'email' => 'test@example.com',
        // ]);

        // Create admin user if it doesn't exist
        if (!\App\Models\User::where('email', 'admin@example.com')->exists()) {
            $admin = \App\Models\User::create([
                'first_name' => 'Admin',
                'last_name' => 'User',
                'email' => 'admin@example.com',
                'password' => bcrypt('admin123'),
                'role' => 'admin',
                'is_verified' => true,
                'contact_number' => 'N/A',
                'address' => 'N/A',
            ]);
            
            // Mark admin email as verified
            $admin->markEmailAsVerified();
        }
    }
}
