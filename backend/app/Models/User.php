<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'first_name', 
        'last_name', 
        'email', 
        'password', 
        'valid_id', 
        'selfie', 
        'role', 
        'contact_number', 
        'address', 
        'latitude', 
        'longitude',
        'is_verified',        // ✅ add this
        'verification_code',  // ✅ add this
        'email_verified_at',  // ✅ add this
        'accepted_terms_at'   // ✅ add this
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'is_verified' => 'boolean',   // ✅ cast to boolean
        'password' => 'hashed',
        'accepted_terms_at' => 'datetime',   // ✅ cast to datetime
    ];

    public function owner()
    {
        return $this->hasOne(Owner::class);
    }
    
    public function pets()
    {
        return $this->owner ? $this->owner->pets : collect();
    }

    public function sendEmailVerificationNotification()
    {
        $this->notify(new \App\Notifications\VerifyEmailNotification);
    }
}
