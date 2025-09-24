<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Pet;
use App\Models\PetIdentification;

class PublicPetController extends Controller
{
    public function lostPets()
    {
        // Get all lost pets
        $lostPets = Pet::with(['owner.user', 'identification'])
            ->where('status', 'lost')
            ->get()
            ->map(function ($pet) {
                return [
                    'id' => $pet->id,
                    'name' => $pet->name,
                    'species' => $pet->species,
                    'breed' => $pet->breed,
                    'age' => $pet->age,
                    'gender' => $pet->gender,
                    'photo' => $pet->photo,
                    'address' => $pet->address,
                    'qr_token' => $pet->identification ? $pet->identification->qr_token : null,
                    'owner_name' => $pet->owner && $pet->owner->user 
                        ? $pet->owner->user->first_name . ' ' . $pet->owner->user->last_name 
                        : 'Unknown',
                    'owner_contact' => $pet->owner ? $pet->owner->contact_number : null,
                ];
            });

        return response()->json(['lost_pets' => $lostPets]);
    }

    public function showByToken($token)
    {
        try {
            // Find pet by QR token
            $petIdentification = PetIdentification::where('qr_token', $token)->first();
            
            if (!$petIdentification) {
                return response()->json(['error' => 'Pet not found'], 404);
            }

            $pet = Pet::with(['owner.user'])->find($petIdentification->pet_id);
            
            if (!$pet) {
                return response()->json(['error' => 'Pet not found'], 404);
            }

            $user = $pet->owner ? $pet->owner->user : null;

            return response()->json([
                'id' => $pet->id,
                'name' => $pet->name,
                'species' => $pet->species,
                'breed' => $pet->breed,
                'age' => $pet->age,
                'gender' => $pet->gender,
                'photo' => $pet->photo,
                'status' => $pet->status,
                'address' => $pet->address,
                // Lost details
                'last_seen_at' => $pet->last_seen_at,
                'last_known_location' => $pet->last_known_location,
                'bounty' => $pet->bounty,
                'medical_info' => $pet->medical_info,
                'owner_name' => $user ? $user->first_name . ' ' . $user->last_name : 'Unknown',
                'owner_first_name' => $user ? $user->first_name : null,
                'owner_last_name' => $user ? $user->last_name : null,
                'owner_contact_number' => $pet->owner ? $pet->owner->contact_number : null,
                'owner_latitude' => $pet->owner ? $pet->owner->latitude : null,
                'owner_longitude' => $pet->owner ? $pet->owner->longitude : null,
            ]);

        } catch (\Exception $e) {
            \Log::error("Error fetching pet by token {$token}: " . $e->getMessage());
            return response()->json(['error' => 'Internal server error'], 500);
        }
    }
}
