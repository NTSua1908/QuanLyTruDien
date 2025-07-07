<?php

namespace App\Http\Controllers;

use App\Models\Pole;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PoleController extends Controller
{
    // Lấy tất cả trụ (GeoJSON)
    public function index(Request $request)
    {
        $query = Pole::query();

        if ($request->has('province') && $request->province !== '') {
            $query->where('province', $request->province);
        }
        if ($request->has('status') && $request->status !== '') {
            $query->where('status', $request->status);
        }

        $poles = $query->get();
        $features = $poles->map(function ($pole) {
            $geometry = \DB::table('poles')->selectRaw('ST_AsGeoJSON(location) as geometry')->where('id', $pole->id)->value('geometry');
            return [
                'type' => 'Feature',
                'geometry' => json_decode($geometry),
                'properties' => [
                    'id' => $pole->id,
                    'name' => $pole->name,
                    'code' => $pole->code,
                    'province' => $pole->province,
                    'status' => $pole->status,
                ],
            ];
        });
        return response()->json([
            'type' => 'FeatureCollection',
            'features' => $features,
        ]);
    }

    // Lấy chi tiết trụ
    public function show($id)
    {
        $pole = Pole::findOrFail($id);
        $geometry = DB::table('poles')->selectRaw('ST_AsGeoJSON(location) as geometry')->where('id', $id)->value('geometry');
        return response()->json([
            'id' => $pole->id,
            'name' => $pole->name,
            'code' => $pole->code,
            'province' => $pole->province,
            'status' => $pole->status,
            'geometry' => json_decode($geometry),
        ]);
    }

    // Thêm trụ mới
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required',
            'code' => 'required|unique:poles',
            'province' => 'required',
            'status' => 'required',
            'lat' => 'required|numeric',
            'lng' => 'required|numeric',
        ]);
        $pole = new Pole($data);
        $pole->location = DB::raw("ST_SetSRID(ST_MakePoint({$data['lng']}, {$data['lat']}), 4326)");
        $pole->save();
        return response()->json(['message' => 'Created', 'id' => $pole->id], 201);
    }

    // Cập nhật thông tin trụ
    public function update(Request $request, $id)
    {
        $pole = Pole::findOrFail($id);
        $data = $request->validate([
            'name' => 'sometimes',
            'code' => 'sometimes|unique:poles,code,' . $id,
            'province' => 'sometimes',
            'status' => 'sometimes',
            'lat' => 'sometimes|numeric',
            'lng' => 'sometimes|numeric',
        ]);
        $pole->fill($data);
        if (isset($data['lat']) && isset($data['lng'])) {
            $pole->location = DB::raw("ST_SetSRID(ST_MakePoint({$data['lng']}, {$data['lat']}), 4326)");
        }
        $pole->save();
        return response()->json(['message' => 'Updated']);
    }

    // Xoá trụ
    public function destroy($id)
    {
        $pole = Pole::findOrFail($id);
        $pole->delete();
        return response()->json(['message' => 'Deleted']);
    }

    // Tìm kiếm theo tên/mã
    public function search(Request $request)
    {
        $q = $request->query('q');
        $poles = Pole::where('name', 'ilike', "%$q%")
            ->orWhere('code', 'ilike', "%$q%")
            ->get();
        return response()->json($poles);
    }

    // Lấy trụ gần vị trí nào đó
    public function nearby(Request $request)
    {
        $lat = $request->query('lat');
        $lng = $request->query('lng');
        $radius = $request->query('radius', 500); // mét
        $poles = Pole::select('*')
            ->selectRaw('ST_Distance(location, ST_SetSRID(ST_MakePoint(?, ?), 4326)) as distance', [$lng, $lat])
            ->whereRaw('ST_DWithin(location, ST_SetSRID(ST_MakePoint(?, ?), 4326), ?)', [$lng, $lat, $radius])
            ->orderBy('distance')
            ->get();
        return response()->json($poles);
    }
}
