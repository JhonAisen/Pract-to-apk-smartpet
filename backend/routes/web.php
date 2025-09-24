<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Mail;

Route::get('/login', function () {
    return response()->json(['message' => 'Unauthenticated'], 401);
})->name('login');

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "web" middleware group. Make something great!
|
*/

Route::get('/', function () {
    return view('welcome');
});

// ✅ Test mail route
Route::get('/test-mail', function () {
    $userEmail = "aisenmunez@gmail.com"; // put your real email here

    Mail::raw('This is a test email from Smart Pet ID System', function ($message) use ($userEmail) {
        $message->to($userEmail)
                ->subject('Smart Pet ID - Email Verification');
    });

    return "Email sent to {$userEmail}";
});

