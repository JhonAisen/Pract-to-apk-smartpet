<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class UserController extends Controller
{
    public function pets(Request $request)
    {
        $user = $request->user();
        $owner = $user->owner;
        if (!$owner) {
            \Log::error('No owner found for user ID: ' . $user->id);
            return response()->json(['pets' => []]);
        }
        $pets = $owner->pets ? $owner->pets->toArray() : [];
        return response()->json(['pets' => $pets]);
    }
}
