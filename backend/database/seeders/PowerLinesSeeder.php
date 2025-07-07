<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PowerLinesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $geojson = file_get_contents(base_path('../vnm33857grid.geojson'));
        $data = json_decode($geojson, true);
        foreach ($data['features'] as $feature) {
            $props = $feature['properties'];
            $coords = $feature['geometry']['coordinates'];
            $linestring = 'LINESTRING(' .
                collect($coords)->map(fn($c) => $c[0] . ' ' . $c[1])->implode(', ') . ')';
            DB::table('power_lines')->insert([
                'name' => 'Line ' . ($props['id'] ?? Str::uuid()),
                'voltage_level' => $props['voltage_kV'] ?? null,
                'geom' => DB::raw("ST_GeomFromText('$linestring', 4326)"),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
}
