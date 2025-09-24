<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

class ForgotPasswordController extends Controller
{
    public function sendResetCode(Request $request)
    {
        $request->validate(['email' => 'required|email']);

        $user = User::where('email', $request->email)->first();
        
        if (!$user) {
            return response()->json(['message' => 'If this email exists, a reset code has been sent.'], 200);
        }

        // Generate 6-digit verification code
        $code = rand(100000, 999999);
        
        // Store code in user record (you might want to add a reset_code field to users table)
        $user->reset_code = $code;
        $user->reset_code_expires_at = now()->addMinutes(15); // Code expires in 15 minutes
        $user->save();

        // Send verification code via email
        Mail::to($user->email)->send(new \App\Mail\PasswordResetCodeMail($code));

        return response()->json(['message' => 'If this email exists, a reset code has been sent.']);
    }
}

