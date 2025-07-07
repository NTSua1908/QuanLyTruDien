<?php

namespace App\Models;

use App\Traits\AuditLoggable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Pole extends Model
{
    use HasFactory, AuditLoggable;
    
    protected $table = 'poles';
    protected $fillable = [
        'name', 'code', 'province', 'status',
    ];
    public $timestamps = true;
    // location là trường geometry, không cần fillable
}
