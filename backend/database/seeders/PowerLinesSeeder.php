<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PowerLinesSeeder extends Seeder
{

    function coordKey(array $coord): string {
        // Round to 6 decimal places (enough precision)
        return round($coord[0], 6) . ',' . round($coord[1], 6);
    }
    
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

        $geojson = file_get_contents(base_path('../vnm33857grid.geojson'));
        $data = json_decode($geojson, true);

        $coordToId = []; // to avoid duplicate poles

        foreach ($data['features'] as $feature) {
            $props = $feature['properties'];
            $coords = $feature['geometry']['coordinates'];

            // Get start and end coordinates
            $start = $coords[0];
            $end = $coords[count($coords) - 1];

            // Insert start pole if not exists
            $startKey = implode(',', $start);
            if (!isset($coordToId[$startKey])) {
                $startId = DB::table('poles')->insertGetId([
                    'name' => 'Start Pole ' . Str::uuid(),
                    'code' => strtoupper(Str::random(8)),
                    'province' => 'Unknown',
                    'status' => 'active',
                    // ✅ MySQL-compatible geometry
                    'location' => DB::raw("ST_GeomFromText('POINT({$start[0]} {$start[1]})', 4326)"),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                $coordToId[$startKey] = $startId;
            }

            // Insert end pole if not exists
            $endKey = implode(',', $end);
            if (!isset($coordToId[$endKey])) {
                $endId = DB::table('poles')->insertGetId([
                    'name' => 'End Pole ' . Str::uuid(),
                    'code' => strtoupper(Str::random(8)),
                    'province' => 'Unknown',
                    'status' => 'active',
                    // ✅ MySQL-compatible geometry
                    'location' => DB::raw("ST_GeomFromText('POINT({$end[0]} {$end[1]})', 4326)"),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
                $coordToId[$endKey] = $endId;
            }

            // Build LINESTRING for geom column
            $linestring = 'LINESTRING(' .
                collect($coords)->map(fn($c) => $c[0] . ' ' . $c[1])->implode(', ') . ')';

            // Insert power line
            DB::table('power_lines')->insert([
                'name' => 'Line ' . ($props['id'] ?? Str::uuid()),
                'voltage_level' => $props['voltage_kV'] ?? null,
                'geom' => DB::raw("ST_GeomFromText('$linestring', 4326)"),
                'start_pole_id' => $coordToId[$startKey],
                'end_pole_id' => $coordToId[$endKey],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

    }
}
