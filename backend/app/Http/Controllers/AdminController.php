<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Pet;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AdminController extends Controller
{
    public function listUsers()
    {
        return response()->json(User::orderBy('id')->get());
    }

    public function deleteUser($id)
    {
        $user = User::findOrFail($id);

        // Prevent self-delete for safety
        if (auth()->id() === $user->id) {
            return response()->json(['message' => 'Cannot delete yourself'], 422);
        }

        $user->delete();
        return response()->json(['message' => 'User deleted']);
    }

    public function listPets()
    {
        return response()->json(Pet::orderByDesc('id')->get());
    }

    public function changePetStatus(Request $request, $id)
    {
        $validated = $request->validate([
            'status' => 'required|in:lost,found',
        ]);

        $pet = Pet::findOrFail($id);
        $pet->status = $validated['status'];
        $pet->save();

        return response()->json(['message' => 'Status updated', 'pet' => $pet]);
    }

    public function listPetPhotos()
    {
        $photos = Pet::whereNotNull('photo')
            ->orderByDesc('id')
            ->pluck('photo');

        return response()->json($photos);
    }

    public function verifyUser($id)
    {
        $user = User::find($id);

        if (!$user) {
            return response()->json(['message' => 'User not found'], 404);
        }

        // ✅ Mark user as fully verified
        $user->is_admin_verified = true; 
        $user->is_verified = 1; 
        $user->email_verified_at = now(); 
        $user->verification_code = null; 
        $user->save();

        return response()->json([
            'message' => 'User verified successfully',
            'user' => $user
        ]);
    }

    public function reports()
    {
        // Basic stats
        $stats = [
            'totalPets' => Pet::count(),
            'totalUsers' => User::count(),
            'lostPets' => Pet::where('status', 'lost')->count(),
            'foundPets' => Pet::where('status', 'found')->count(),
        ];

        // Monthly registrations (last 12 months)
        $registrations = [];
        for ($i = 11; $i >= 0; $i--) {
            $date = Carbon::now()->subMonths($i);
            $monthStart = $date->copy()->startOfMonth();
            $monthEnd = $date->copy()->endOfMonth();

            $registrations[] = [
                'month' => $date->format('M'),
                'registrations' => Pet::whereBetween('created_at', [$monthStart, $monthEnd])->count(),
                'lost' => Pet::where('status', 'lost')->whereBetween('created_at', [$monthStart, $monthEnd])->count(),
                'found' => Pet::where('status', 'found')->whereBetween('created_at', [$monthStart, $monthEnd])->count(),
            ];
        }

        // Lost vs Found
        $lostVsFound = [
            ['status' => 'Lost', 'count' => $stats['lostPets']],
            ['status' => 'Found', 'count' => $stats['foundPets']],
        ];

        // Species distribution
        $speciesData = Pet::select('species', DB::raw('count(*) as count'))
            ->groupBy('species')
            ->get();

        $speciesDistribution = [];
        $colors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#8dd1e1'];
        $colorIndex = 0;

        foreach ($speciesData as $species) {
            $speciesDistribution[] = [
                'name' => ucfirst($species->species),
                'value' => $species->count,
                'color' => $colors[$colorIndex % count($colors)]
            ];
            $colorIndex++;
        }

        // Default if no pets
        if (empty($speciesDistribution)) {
            $speciesDistribution = [
                ['name' => 'Dogs', 'value' => 65, 'color' => '#8884d8'],
                ['name' => 'Cats', 'value' => 25, 'color' => '#82ca9d'],
                ['name' => 'Others', 'value' => 10, 'color' => '#ffc658'],
            ];
        }

        return response()->json([
            'stats' => $stats,
            'charts' => [
                'registrations' => $registrations,
                'lostVsFound' => $lostVsFound,
                'speciesDistribution' => $speciesDistribution,
            ]
        ]);
    }
}
