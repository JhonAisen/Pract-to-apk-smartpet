<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pets', function (Blueprint $table) {
            $table->dateTime('last_seen_at')->nullable()->after('is_lost');
            $table->string('last_known_location')->nullable()->after('last_seen_at');
            $table->unsignedInteger('bounty')->nullable()->after('last_known_location');
        });
    }

    public function down(): void
    {
        Schema::table('pets', function (Blueprint $table) {
            $table->dropColumn(['last_seen_at', 'last_known_location', 'bounty']);
        });
    }
};



