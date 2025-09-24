<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Pet;
use App\Models\PetIdentification;
use App\Models\Owner;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Endroid\QrCode\Builder\Builder;
use Endroid\QrCode\Writer\PngWriter;
use Illuminate\Support\Facades\Storage;

class PetController extends Controller
{
    // List all pets of logged-in owner
    public function index()
    {
        $user = Auth::user();
        $owner = $user->owner;

        if (!$owner) {
            return response()->json([]);
        }

        // Include owner's contact number so the dashboard can display it
        $pets = Pet::with('owner')
            ->where('owner_id', $owner->id)
            ->orderByDesc('id')
            ->get()
            ->map(function ($pet) {
                $pet->contact_number = optional($pet->owner)->contact_number;
                return $pet;
            });

        return response()->json($pets);
    }

    // Register pet + create owner automatically + QR code
    public function store(Request $request)
    {
        $user = Auth::user();

        $validated = $request->validate([
            'name'            => 'required|string|max:255',
            'species'         => 'required|string|max:255',
            'breed'           => 'nullable|string|max:255',
            'color'           => 'nullable|string|max:255',
            'age'             => 'nullable|integer',
            'gender'          => 'nullable|string|in:male,female',
            'photo'           => 'nullable|image|max:2048',
            'address'         => 'required|string|max:255',
            'contact_number'  => 'required|string|max:20',
            'medical_info'    => 'nullable|string',
        ]);

        // Upload pet photo
        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store('pets', 'public');
        }

        // Create or get owner
        $owner = Owner::firstOrCreate(
            ['user_id' => $user->id],
            [
                'contact_number' => $validated['contact_number'],
                'address'        => $validated['address'],
                'latitude'       => $user->latitude,
                'longitude'      => $user->longitude,
            ]
        );

        // Create pet
        $pet = Pet::create([
            'owner_id' => $owner->id,
            'name'     => $validated['name'],
            'species'  => $validated['species'],
            'breed'    => $validated['breed'] ?? null,
            'color'    => $validated['color'] ?? null,
            'age'      => $validated['age'] ?? null,
            'gender'   => $validated['gender'] ?? null,
            'photo'    => $photoPath,
            'status'   => 'safe',
            'address'  => $validated['address'],
            'medical_info' => $validated['medical_info'] ?? null,
        ]);

        // Generate unique QR token
        $qrToken = Str::uuid()->toString();
        $qrImagePath = "qrcodes/{$qrToken}.png";

        Storage::disk('public')->makeDirectory('qrcodes');
        if (!is_dir(public_path('qrcodes'))) {
            mkdir(public_path('qrcodes'), 0755, true);
        }

        $qrUrl = "http://localhost:3000/pet-info/{$qrToken}";

        $result = Builder::create()
            ->writer(new PngWriter())
            ->data($qrUrl)
            ->size(400)
            ->margin(20)
            ->build();

        $qrImageData = $result->getString();
        Storage::disk('public')->put($qrImagePath, $qrImageData);
        file_put_contents(public_path($qrImagePath), $qrImageData);

        PetIdentification::create([
            'pet_id'   => $pet->id,
            'qr_token' => $qrToken,
            'qr_image' => $qrImagePath,
        ]);

        $imageUrl = asset("storage/{$qrImagePath}");

        return response()->json([
            'message' => 'Pet registered successfully!',
            'pet'     => $pet,
            'qr'      => [
                'token' => $qrToken,
                'image_url' => $imageUrl,
            ],
        ], 201);
    }

    // Show single pet with owner info
    public function show($id)
    {
        $pet = Pet::with(['owner.user'])->findOrFail($id);
        $user = $pet->owner ? $pet->owner->user : null;

        return response()->json([
            'id'                  => $pet->id,
            'name'                => $pet->name,
            'species'             => $pet->species,
            'breed'               => $pet->breed,
            'age'                 => $pet->age,
            'gender'              => $pet->gender,
            'photo'               => $pet->photo,
            'status'              => $pet->status,
            'address'             => $pet->address,
            'owner_name'          => $user ? $user->first_name . ' ' . $user->last_name : null,
            'owner_contact'       => $pet->owner ? $pet->owner->contact_number : null,
            'owner_latitude'      => $pet->owner ? $pet->owner->latitude : null,
            'owner_longitude'     => $pet->owner ? $pet->owner->longitude : null,
        ]);
    }

    // Update pet info (owner only)
    public function update(Request $request, $id)
    {
        $user = Auth::user();
        $pet = Pet::findOrFail($id);
        $owner = $user->owner;

        if (!$owner || $pet->owner_id !== $owner->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $validated = $request->validate([
            'name'    => 'sometimes|string|max:255',
            'species' => 'sometimes|string|max:255',
            'breed'   => 'sometimes|string|max:255',
            'color'   => 'sometimes|string|nullable|max:255',
            'age'     => 'sometimes|integer',
            'gender'  => 'sometimes|in:male,female',
            'photo'   => 'sometimes|image|max:2048',
            'address' => 'sometimes|string|max:255',
            'status'  => 'sometimes|in:lost,found,safe',
            'medical_info' => 'sometimes|string|nullable',
        ]);

        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store('pets', 'public');
            $pet->photo = $photoPath;
        }

        foreach (['name','species','breed','color','age','gender','address','status','medical_info'] as $field) {
            if (isset($validated[$field])) {
                $pet->{$field} = $validated[$field];
            }
        }

        $pet->save();

        return response()->json([
            'message' => 'Pet updated successfully',
            'pet'     => $pet->fresh(),
        ]);
    }

    // Delete pet (owner only)
    public function destroy($id)
    {
        $user = Auth::user();
        $pet = Pet::findOrFail($id);
        $owner = $user->owner;

        if (!$owner || $pet->owner_id !== $owner->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $pet->delete();

        return response()->json(['message' => 'Pet deleted successfully']);
    }

    // Mark pet as lost
    public function markLost($id)
    {
        $user = Auth::user();
        $pet = Pet::findOrFail($id);
        $owner = $user->owner;

        if (!$owner || $pet->owner_id !== $owner->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $pet->status = 'lost';
        $pet->save();

        return response()->json(['message' => 'Pet marked as lost', 'pet' => $pet]);
    }

    // Mark pet as found
    public function markFound($id)
    {
        $user = Auth::user();
        $pet = Pet::findOrFail($id);
        $owner = $user->owner;

        if (!$owner || $pet->owner_id !== $owner->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $pet->status = 'found';
        $pet->save();

        return response()->json(['message' => 'Pet marked as found', 'pet' => $pet]);
    }

    // Optional: Search pets by name or species
    public function search($query)
    {
        $user = Auth::user();
        $owner = $user->owner;

        if (!$owner) {
            return response()->json([]);
        }

        $pets = Pet::where('owner_id', $owner->id)
            ->where(function($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                  ->orWhere('species', 'like', "%{$query}%");
            })
            ->get();

        return response()->json($pets);
    }

    // Toggle lost status of a pet
    public function toggleLost($id)
    {
        $user = Auth::user();
        $pet = Pet::findOrFail($id);
        $owner = $user->owner;

        if (!$owner || $pet->owner_id !== $owner->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        // Toggle the is_lost status
        $pet->is_lost = !$pet->is_lost;
        $pet->status = $pet->is_lost ? 'lost' : 'found';

        // If pet is found now, clear lost details
        if (!$pet->is_lost) {
            $pet->last_seen_at = null;
            $pet->last_known_location = null;
            $pet->bounty = null;
        }

        $pet->save();

        return response()->json([
            'message' => $pet->is_lost ? 'Pet marked as lost' : 'Pet marked as found',
            'pet' => $pet
        ]);
    }

    // Save lost details: last_seen_at, last_known_location, bounty
    public function updateLostDetails(Request $request, $id)
    {
        $user = Auth::user();
        $pet = Pet::findOrFail($id);
        $owner = $user->owner;

        if (!$owner || $pet->owner_id !== $owner->id) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $validated = $request->validate([
            'last_seen_at' => 'nullable|date',
            'last_known_location' => 'nullable|string|max:255',
            'bounty' => 'nullable|integer|min:0',
        ]);

        foreach (['last_seen_at','last_known_location','bounty'] as $field) {
            if (array_key_exists($field, $validated)) {
                $pet->{$field} = $validated[$field];
            }
        }
        $pet->is_lost = true;
        $pet->status = 'lost';
        $pet->save();

        return response()->json(['success' => true, 'pet' => $pet]);
    }
}
