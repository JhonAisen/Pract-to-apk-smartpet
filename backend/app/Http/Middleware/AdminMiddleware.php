<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        
        // Debug logging
        \Log::info('Admin middleware check', [
            'user_id' => $user ? $user->id : null,
            'user_email' => $user ? $user->email : null,
            'user_role' => $user ? $user->role : null,
            'is_authenticated' => auth()->check(),
            'token' => $request->bearerToken() ? 'present' : 'missing'
        ]);
        
        if (!$user) {
            return response()->json(['message' => 'Unauthorized - No user found'], 401);
        }
        
        if ($user->role !== 'admin') {
            return response()->json([
                'message' => 'Forbidden - Admin access required', 
                'user_role' => $user->role,
                'user_id' => $user->id
            ], 403);
        }
        
        return $next($request);
    }
}
