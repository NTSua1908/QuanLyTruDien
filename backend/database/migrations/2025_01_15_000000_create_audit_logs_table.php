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
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->string('action'); // create, update, delete
            $table->string('table_name'); // poles, power_lines
            $table->unsignedBigInteger('record_id'); // ID của bản ghi được thao tác
            $table->unsignedBigInteger('user_id')->nullable(); // ID người thao tác
            $table->string('user_name')->nullable(); // Tên người thao tác
            $table->json('old_values')->nullable(); // Giá trị cũ (cho update/delete)
            $table->json('new_values')->nullable(); // Giá trị mới (cho create/update)
            $table->string('ip_address')->nullable(); // IP của người thao tác
            $table->string('user_agent')->nullable(); // User agent
            $table->text('description')->nullable(); // Mô tả chi tiết
            $table->timestamps();
            
            // Indexes
            $table->index(['table_name', 'record_id']);
            $table->index(['user_id']);
            $table->index(['action']);
            $table->index(['created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
}; 