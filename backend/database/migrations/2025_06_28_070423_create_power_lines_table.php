<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('power_lines', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('voltage_level', 50);
            $table->unsignedBigInteger('start_pole_id')->nullable();
            $table->unsignedBigInteger('end_pole_id')->nullable();
            $table->linestring('geom', '4326');
            $table->double('length_km')->nullable();
            $table->timestamps();

            $table->foreign('start_pole_id')->references('id')->on('poles')->onDelete('cascade');
            $table->foreign('end_pole_id')->references('id')->on('poles')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('power_lines');
    }
};
