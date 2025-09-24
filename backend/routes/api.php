<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PetController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\PublicPetController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\Auth\ForgotPasswordController;
use App\Http\Controllers\Auth\ResetPasswordController;

// AUTH
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::get('/user', [AuthController::class, 'user']);
Route::post('/auth/check-email', [AuthController::class, 'checkEmail']);
Route::post('/auth/forgot-password', [ForgotPasswordController::class, 'sendResetCode']);
Route::post('/auth/verify-reset-code', [ResetPasswordController::class, 'verifyResetCode']);
Route::post('/auth/reset-password', [ResetPasswordController::class, 'resetPassword']);


// Email verification routes
Route::get('/auth/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])->name('verification.verify');
Route::post('/auth/resend-verification', [AuthController::class, 'resendVerificationCode']);

// PROTECTED ROUTES (require auth)
Route::middleware('auth:sanctum')->group(function () {
    // User
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/user/pets', [UserController::class, 'pets']);
    Route::put('/user', [AuthController::class, 'updateProfile']);
    Route::post('/user/change-password', [AuthController::class, 'changePassword']);
    
    // Email verification
    Route::get('/auth/check-verification', [AuthController::class, 'checkEmailVerification']);

    // Pet Management
    Route::get('/pets', [PetController::class, 'index']);
    Route::post('/pets', [PetController::class, 'store']);
    Route::get('/pets/{id}', [PetController::class, 'show']);
    Route::put('/pets/{id}', [PetController::class, 'update']);
    Route::delete('/pets/{id}', [PetController::class, 'destroy']);
    Route::get('/pets/search/{query}', [PetController::class, 'search']);
    Route::post('/pets/{id}/mark-lost', [PetController::class, 'markLost']);
    Route::post('/pets/{id}/mark-found', [PetController::class, 'markFound']);
    Route::patch('/pets/{id}/toggle-lost', [PetController::class, 'toggleLost']);
    Route::patch('/pets/{id}/lost-details', [PetController::class, 'updateLostDetails']);

    // Admin
    Route::middleware('admin')->prefix('admin')->group(function () {
        Route::get('/users', [AdminController::class, 'listUsers']);
        Route::post('/users/{id}/verify', [AdminController::class, 'verifyUser']);
        Route::delete('/users/{id}', [AdminController::class, 'deleteUser']);
        Route::get('/pets', [AdminController::class, 'listPets']);
        Route::put('/pets/{id}/status', [AdminController::class, 'changePetStatus']);
        Route::get('/pet-photos', [AdminController::class, 'listPetPhotos']);
        Route::get('/reports', [AdminController::class, 'reports']);
    });
});

// PUBLIC ROUTES
Route::get('/public/pets/lost', [PublicPetController::class, 'lostPets']);
Route::get('/public/pets/{token}', [PublicPetController::class, 'showByToken']);
Route::post('/auth/verify-code', [AuthController::class, 'verifyCode']);
