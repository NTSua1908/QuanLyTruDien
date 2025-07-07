<?php

namespace App\Models;

use App\Traits\AuditLoggable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PowerLine extends Model
{
    use HasFactory, AuditLoggable;
    
    protected $table = 'power_lines';
    protected $fillable = [
        'name', 'voltage_level', 'start_pole_id', 'end_pole_id', 'length_km',
    ];
    public $timestamps = true;
    // geom là trường geometry, không cần fillable
}
