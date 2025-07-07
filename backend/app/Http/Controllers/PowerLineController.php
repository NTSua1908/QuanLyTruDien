<?php

namespace App\Http\Controllers;

use App\Models\PowerLine;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PowerLineController extends Controller
{
    // Lấy danh sách dây (GeoJSON)
    public function index()
    {
        $lines = PowerLine::all();
        $features = $lines->map(function ($line) {
            $geometry = DB::table('power_lines')->selectRaw('ST_AsGeoJSON(geom) as geometry')->where('id', $line->id)->value('geometry');
            return [
                'type' => 'Feature',
                'geometry' => json_decode($geometry),
                'properties' => [
                    'id' => $line->id,
                    'name' => $line->name,
                    'voltage_level' => $line->voltage_level,
                    'start_pole_id' => $line->start_pole_id,
                    'end_pole_id' => $line->end_pole_id,
                    'length_km' => $line->length_km,
                ],
            ];
        });
        return response()->json([
            'type' => 'FeatureCollection',
            'features' => $features,
        ]);
    }

    // Lấy chi tiết
    public function show($id)
    {
        $line = PowerLine::findOrFail($id);
        $geometry = DB::table('power_lines')->selectRaw('ST_AsGeoJSON(geom) as geometry')->where('id', $id)->value('geometry');
        return response()->json([
            'id' => $line->id,
            'name' => $line->name,
            'voltage_level' => $line->voltage_level,
            'start_pole_id' => $line->start_pole_id,
            'end_pole_id' => $line->end_pole_id,
            'length_km' => $line->length_km,
            'geometry' => json_decode($geometry),
        ]);
    }

    // Thêm mới tuyến dây
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required',
            'voltage_level' => 'required',
            'start_pole_id' => 'nullable|integer',
            'end_pole_id' => 'nullable|integer',
            'length_km' => 'nullable|numeric',
            'geom' => 'required|array', // array of [lng, lat]
        ]);
        $coords = $data['geom'];
        $linestring = 'LINESTRING(' . collect($coords)->map(fn($c) => $c[0] . ' ' . $c[1])->implode(', ') . ')';
        $line = new PowerLine($data);
        $line->geom = DB::raw("ST_GeomFromText('$linestring', 4326)");
        $line->save();
        return response()->json(['message' => 'Created', 'id' => $line->id], 201);
    }

    // Cập nhật tuyến
    public function update(Request $request, $id)
    {
        $line = PowerLine::findOrFail($id);
        $data = $request->validate([
            'name' => 'sometimes',
            'voltage_level' => 'sometimes',
            'start_pole_id' => 'nullable|integer',
            'end_pole_id' => 'nullable|integer',
            'length_km' => 'nullable|numeric',
            'geom' => 'sometimes|array',
        ]);
        $line->fill($data);
        if (isset($data['geom'])) {
            $coords = $data['geom'];
            $linestring = 'LINESTRING(' . collect($coords)->map(fn($c) => $c[0] . ' ' . $c[1])->implode(', ') . ')';
            $line->geom = DB::raw("ST_GeomFromText('$linestring', 4326)");
        }
        $line->save();
        return response()->json(['message' => 'Updated']);
    }

    // Xoá dây
    public function destroy($id)
    {
        $line = PowerLine::findOrFail($id);
        $line->delete();
        return response()->json(['message' => 'Deleted']);
    }

    // Lấy các dây điện trong bounding box
    public function within(Request $request)
    {
        $bbox = $request->query('bbox'); // bbox: minLng,minLat,maxLng,maxLat
        if (!$bbox) return response()->json(['error' => 'bbox required'], 400);
        [$minLng, $minLat, $maxLng, $maxLat] = explode(',', $bbox);
        $lines = PowerLine::select('*')
            ->whereRaw("ST_Within(geom, ST_MakeEnvelope(?, ?, ?, ?, 4326))", [$minLng, $minLat, $maxLng, $maxLat])
            ->get();
        $features = $lines->map(function ($line) {
            $geometry = DB::table('power_lines')->selectRaw('ST_AsGeoJSON(geom) as geometry')->where('id', $line->id)->value('geometry');
            return [
                'type' => 'Feature',
                'geometry' => json_decode($geometry),
                'properties' => [
                    'id' => $line->id,
                    'name' => $line->name,
                    'voltage_level' => $line->voltage_level,
                    'start_pole_id' => $line->start_pole_id,
                    'end_pole_id' => $line->end_pole_id,
                    'length_km' => $line->length_km,
                ],
            ];
        });
        return response()->json([
            'type' => 'FeatureCollection',
            'features' => $features,
        ]);
    }
}
