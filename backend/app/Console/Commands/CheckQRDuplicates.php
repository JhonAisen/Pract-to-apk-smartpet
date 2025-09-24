<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\PetIdentification;
use Illuminate\Support\Facades\DB;

class CheckQRDuplicates extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'qr:check-duplicates';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Check for duplicate QR tokens in the database';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Checking for duplicate QR tokens...');
        
        // Check total count
        $totalCount = PetIdentification::count();
        $this->info("Total QR tokens: {$totalCount}");
        
        // Check unique count
        $uniqueCount = PetIdentification::distinct('qr_token')->count();
        $this->info("Unique QR tokens: {$uniqueCount}");
        
        if ($totalCount !== $uniqueCount) {
            $this->error("Found duplicates! Total: {$totalCount}, Unique: {$uniqueCount}");
            
            // Find actual duplicates
            $duplicates = DB::table('pet_identifications')
                ->select('qr_token', DB::raw('count(*) as count'))
                ->groupBy('qr_token')
                ->havingRaw('count(*) > 1')
                ->get();
                
            foreach ($duplicates as $duplicate) {
                $this->error("Token '{$duplicate->qr_token}' appears {$duplicate->count} times");
            }
        } else {
            $this->info("No duplicates found!");
        }
        
        // Show all tokens for inspection
        $this->info("\nAll QR tokens:");
        $tokens = PetIdentification::all(['qr_token', 'pet_id']);
        foreach ($tokens as $token) {
            $this->line("Token: {$token->qr_token} (Pet ID: {$token->pet_id})");
        }
        
        return 0;
    }
}
