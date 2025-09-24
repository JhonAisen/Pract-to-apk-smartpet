<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Pet;
use App\Models\PetIdentification;
use Illuminate\Support\Str;
use Endroid\QrCode\Builder\Builder;
use Endroid\QrCode\Writer\PngWriter;
use Illuminate\Support\Facades\Storage;

class RegenerateQRCodes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'qr:regenerate-all {--force : Overwrite existing QR images}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Regenerate QR codes for all pets that are missing image files';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Regenerating QR codes for all pets...');
        $force = (bool) $this->option('force');
        if ($force) {
            $this->warn('Force mode enabled: existing QR images will be overwritten.');
        }
        
        // Get all pets with their identifications
        $pets = Pet::with('identification')->get();
        
        $this->info("Found {$pets->count()} pets");
        
        $regenerated = 0;
        $errors = 0;
        
        foreach ($pets as $pet) {
            if (!$pet->identification) {
                $this->warn("Pet {$pet->id} ({$pet->name}) has no identification record");
                continue;
            }
            
            $token = $pet->identification->qr_token;
            $qrImagePath = "qrcodes/{$token}.png";
            
            // Check if QR image file exists
            $publicPath = public_path($qrImagePath);
            $storagePath = storage_path("app/public/{$qrImagePath}");
            
            if (!$force && file_exists($publicPath) && file_exists($storagePath)) {
                $this->line("Pet {$pet->id} ({$pet->name}): QR code already exists");
                continue;
            }
            
            try {
                $this->info("Regenerating QR code for Pet {$pet->id} ({$pet->name}) with token: {$token}");
                
                // Ensure directory exists
                Storage::disk('public')->makeDirectory('qrcodes');
                if (!is_dir(public_path('qrcodes'))) {
                    mkdir(public_path('qrcodes'), 0755, true);
                }
                
                // Create QR code URL
                $qrUrl = "http://localhost:3000/pet-info/{$token}";
                
                // Generate QR code
                $result = Builder::create()
                    ->writer(new PngWriter())
                    ->data($qrUrl)
                    ->size(400)
                    ->margin(30)
                    ->build();

                $qrImageData = $result->getString();
                
                // Save to storage and public directory
                Storage::disk('public')->put($qrImagePath, $qrImageData);
                file_put_contents($publicPath, $qrImageData);
                
                $this->info("✅ QR code " . ($force ? 'written' : 'regenerated') . " for Pet {$pet->id}");
                $regenerated++;
                
            } catch (\Exception $e) {
                $this->error("❌ Failed to regenerate QR code for Pet {$pet->id}: " . $e->getMessage());
                $errors++;
            }
        }
        
        $this->info("\nRegeneration complete!");
        $this->info("Regenerated: {$regenerated}");
        $this->info("Errors: {$errors}");
        
        return 0;
    }
}
