<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Hash;
use App\Models\User;
use App\Models\Owner;

class AuthController extends Controller
{
    /**
     * Register new user
     */
    public function register(Request $request)
    {
        $validated = $request->validate([
            'first_name'      => 'required|string|max:255',
            'last_name'       => 'required|string|max:255',
            'email'           => 'required|email|unique:users,email',
            'password'        => 'required|confirmed|min:6',
            'valid_id'        => 'required|file|mimes:jpg,jpeg,png,pdf',
            'selfie'          => 'required|image|mimes:jpg,jpeg,png',
            'contact_number'  => 'required|string|max:255',
            'address'         => 'required|string|max:255',
            'latitude'        => 'nullable|numeric|between:-90,90',
            'longitude'       => 'nullable|numeric|between:-180,180',
            'accepted_terms'  => 'required|accepted',  // ✅ add this
        ]);

        // Upload files
        $validIdPath = $request->file('valid_id')->store('valid_ids', 'public');
        $selfiePath  = $request->file('selfie')->store('selfies', 'public');

        // Create user
        $user = User::create([
            'first_name'     => $validated['first_name'],
            'last_name'      => $validated['last_name'],
            'email'          => $validated['email'],
            'password'       => bcrypt($validated['password']),
            'valid_id'       => $validIdPath,
            'selfie'         => $selfiePath,
            'contact_number' => $validated['contact_number'],
            'address'        => $validated['address'],
            'role'           => 'user',
            'latitude'       => $request->input('latitude'),
            'longitude'      => $request->input('longitude'),
            'is_verified'    => 0, // admin approval pending
            'accepted_terms_at' => now(),  // ✅ add this
        ]);

        // ✅ Automatically create Owner record linked to this user
        Owner::firstOrCreate(
            ['user_id' => $user->id],
            [
                'contact_number' => $validated['contact_number'],
                'address'        => $validated['address'],
                'latitude'       => $user->latitude,
                'longitude'      => $user->longitude,
            ]
        );

        // Generate verification code
        $code = rand(100000, 999999);
        $user->verification_code = $code;
        $user->save();

        // Send verification email
        Mail::to($user->email)->send(new \App\Mail\VerificationCodeMail($code));

        return response()->json([
            'message' => 'Registration successful! Please check your email for a verification code.',
            'user'    => $user
        ], 201);
    }

    /**
     * Login
     */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        if (!Auth::attempt($credentials)) {
            return response()->json(['message' => 'Invalid email or password'], 401);
        }

        $user = Auth::user();

        // Check email verification
        if ($user->role !== 'admin' && !$user->email_verified_at) {
            Auth::logout();
            return response()->json([
                'message' => 'Please verify your email before logging in.'
            ], 403);
        }

        // Check admin approval
        if ($user->role !== 'admin' && (int)($user->is_verified ?? 0) !== 1) {
            Auth::logout();
            return response()->json([
                'message' => 'Your account is pending admin approval.'
            ], 403);
        }

        // Login successful → create token
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'user'    => $user,
            'token'   => $token,
        ]);
    }

    /**
     * Verify email using code
     */
    public function verifyCode(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'code'  => 'required'
        ]);

        $user = User::where('email', $request->email)->first();

        if ($user && $user->verification_code == $request->code) {
            $user->email_verified_at = now();
            $user->verification_code = null;
            $user->save();

            return response()->json(['message' => 'Email verified successfully. Wait for admin approval.']);
        }

        return response()->json(['message' => 'Invalid verification code'], 400);
    }

    /**
     * Resend verification code
     */
    public function resendVerificationCode(Request $request)
    {
        try {
            $request->validate(['email' => 'required|email']);

            $user = User::where('email', $request->email)->first();

            if (!$user) {
                return response()->json(['message' => 'User not found'], 404);
            }

            if ($user->email_verified_at) {
                return response()->json(['message' => 'Email already verified'], 400);
            }

            $code = rand(100000, 999999);
            $user->verification_code = $code;
            $user->save();

            Mail::to($user->email)->send(new \App\Mail\VerificationCodeMail($code));

            return response()->json(['message' => 'Verification code resent.']);
        } catch (\Exception $e) {
            \Log::error('Resend verification error: ' . $e->getMessage());
            return response()->json(['message' => 'Failed to resend verification code: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Check if email is available
     */
    public function checkEmail(Request $request)
    {
        $request->validate([
            'email' => 'required|email'
        ]);

        $email = $request->email;
        $user = User::where('email', $email)->first();

        return response()->json([
            'available' => !$user,
            'message' => $user ? 'Email is already registered' : 'Email is available'
        ]);
    }

 public function user(Request $request)
    {
        $user = $request->user();

        // Load owner relation if available (for optional extra fields)
        $user->load('owner');

        return response()->json([
            'id'             => $user->id,
            'first_name'     => $user->first_name,
            'last_name'      => $user->last_name,
            'name'           => trim(($user->first_name . ' ' . $user->last_name)) ?: $user->name,
            'email'          => $user->email,
            'email_verified' => $user->email_verified_at ? true : false,

            // Prefer values from users table
            'contact_number' => $user->contact_number,
            'address'        => $user->address,

            // Optional extra fields from owners table
            'bio'            => optional($user->owner)->bio,
            'profile_photo'  => optional($user->owner)->profile_photo
                                    ? url('storage/' . $user->owner->profile_photo)
                                    : null,
        ]);
    }

    public function updateProfile(Request $request)
{
    $user = $request->user();

    $validated = $request->validate([
        'name' => 'sometimes|string|max:255',
        'email' => 'sometimes|email|unique:users,email,' . $user->id,
        'password' => 'sometimes|string|min:6|confirmed',
    ]);

    // Update fields if provided
    if (isset($validated['name'])) {
        $user->name = $validated['name'];
    }
    if (isset($validated['email'])) {
        $user->email = $validated['email'];
    }
    if (isset($validated['password'])) {
        $user->password = bcrypt($validated['password']);
    }

    $user->save();

    return response()->json([
        'message' => 'Profile updated successfully',
        'user' => $user
    ]);
}

public function changePassword(Request $request)
{
    $user = $request->user();

    $validated = $request->validate([
        'current_password' => 'required',
        'new_password' => 'required|string|min:6|confirmed',
    ]);

    // Check if current password matches
    if (!Hash::check($validated['current_password'], $user->password)) {
        return response()->json(['message' => 'Current password is incorrect'], 400);
    }

    // Update password
    $user->password = bcrypt($validated['new_password']);
    $user->save();

    return response()->json(['message' => 'Password changed successfully']);
}


}
