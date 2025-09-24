<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class ResetPasswordController extends Controller
{
    public function verifyResetCode(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'code' => 'required|string|size:6',
        ]);

        $user = User::where('email', $request->email)
                   ->where('reset_code', $request->code)
                   ->where('reset_code_expires_at', '>', now())
                   ->first();

        if (!$user) {
            return response()->json(['message' => 'Invalid or expired reset code.'], 400);
        }

        return response()->json(['message' => 'Reset code verified successfully.']);
    }

    public function resetPassword(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'code' => 'required|string|size:6',
            'password' => 'required|confirmed|min:6',
        ]);

        $user = User::where('email', $request->email)
                   ->where('reset_code', $request->code)
                   ->where('reset_code_expires_at', '>', now())
                   ->first();

        if (!$user) {
            return response()->json(['message' => 'Invalid or expired reset code.'], 400);
        }

        // Update password and clear reset code
        $user->password = Hash::make($request->password);
        $user->reset_code = null;
        $user->reset_code_expires_at = null;
        $user->save();

        return response()->json(['message' => 'Password has been reset successfully.']);
    }
}


