<?php

namespace App\Http\Controllers;

use App\Models\Pole;
use App\Models\PowerLine;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PathFindingController extends Controller
{
    /**
     * Tìm đường đi ngắn nhất giữa hai trụ điện
     * Sử dụng thuật toán Dijkstra với PostGIS
     */
    public function findPath(Request $request)
    {
        $request->validate([
            'start_pole_id' => 'required|integer|exists:poles,id',
            'end_pole_id' => 'required|integer|exists:poles,id',
            'algorithm' => 'nullable|in:dijkstra,simple,all'
        ]);

        $startPoleId = $request->start_pole_id;
        $endPoleId = $request->end_pole_id;
        $algorithm = $request->algorithm ?? 'dijkstra';

        if ($startPoleId === $endPoleId) {
            return response()->json([
                'error' => 'Trụ đầu và trụ cuối không được giống nhau'
            ], 400);
        }

        try {
            $path = $this->calculatePath($startPoleId, $endPoleId, $algorithm);
            
            return response()->json([
                'success' => true,
                'path' => $path,
                'start_pole' => Pole::find($startPoleId),
                'end_pole' => Pole::find($endPoleId),
                'algorithm' => $algorithm
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Không tìm thấy đường đi giữa hai trụ này',
                'details' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Tính toán đường đi sử dụng PostGIS
     */
    private function calculatePath($startPoleId, $endPoleId, $algorithm = 'dijkstra')
    {
        // Lấy tọa độ của trụ đầu và trụ cuối
        $startPole = DB::table('poles')
            ->selectRaw('ST_AsGeoJSON(location) as geometry')
            ->where('id', $startPoleId)
            ->first();
        
        $endPole = DB::table('poles')
            ->selectRaw('ST_AsGeoJSON(location) as geometry')
            ->where('id', $endPoleId)
            ->first();

        if (!$startPole || !$endPole) {
            throw new \Exception('Không tìm thấy trụ điện');
        }

        $startGeom = json_decode($startPole->geometry);
        $endGeom = json_decode($endPole->geometry);

        if ($algorithm === 'simple') {
            // Đường đi đơn giản - đường thẳng
            return $this->getSimplePath($startGeom, $endGeom, $startPoleId, $endPoleId);
        } else {
            // Đường đi qua mạng lưới dây điện
            return $this->getNetworkPath($startPoleId, $endPoleId);
        }
    }

    /**
     * Đường đi đơn giản - đường thẳng giữa 2 trụ
     */
    private function getSimplePath($startGeom, $endGeom, $startPoleId, $endPoleId)
    {
        $startCoords = $startGeom->coordinates;
        $endCoords = $endGeom->coordinates;

        // Tính khoảng cách
        $distance = DB::select("
            SELECT ST_Distance(
                ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography,
                ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography
            ) / 1000 as distance_km
        ", [$startCoords[0], $startCoords[1], $endCoords[0], $endCoords[1]])[0]->distance_km;

        return [
            'type' => 'Feature',
            'geometry' => [
                'type' => 'LineString',
                'coordinates' => [$startCoords, $endCoords]
            ],
            'properties' => [
                'path_type' => 'direct',
                'distance_km' => round($distance, 3),
                'start_pole_id' => $startPoleId,
                'end_pole_id' => $endPoleId,
                'description' => 'Đường đi trực tiếp giữa hai trụ'
            ]
        ];
    }

    /**
     * Đường đi qua mạng lưới dây điện
     */
    private function getNetworkPath($startPoleId, $endPoleId)
    {
        // Tìm tất cả tuyến dây có kết nối với trụ đầu
        $connectedLines = PowerLine::where('start_pole_id', $startPoleId)
            ->orWhere('end_pole_id', $startPoleId)
            ->get();

        if ($connectedLines->isEmpty()) {
            throw new \Exception('Trụ đầu không có kết nối với mạng lưới');
        }

        // Tìm đường đi ngắn nhất qua mạng lưới
        $path = $this->findShortestPath($startPoleId, $endPoleId);
        
        if (empty($path)) {
            throw new \Exception('Không tìm thấy đường đi qua mạng lưới');
        }

        return $path;
    }

    /**
     * Thuật toán tìm đường đi ngắn nhất (đơn giản hóa)
     */
    private function findShortestPath($startPoleId, $endPoleId)
    {
        // Lấy tất cả tuyến dây có kết nối
        $lines = PowerLine::whereNotNull('start_pole_id')
            ->whereNotNull('end_pole_id')
            ->get();

        // Tạo đồ thị
        $graph = [];
        foreach ($lines as $line) {
            $start = $line->start_pole_id;
            $end = $line->end_pole_id;
            $length = $line->length_km ?? 1; // Mặc định 1km nếu chưa có

            if (!isset($graph[$start])) $graph[$start] = [];
            if (!isset($graph[$end])) $graph[$end] = [];

            $graph[$start][$end] = $length;
            $graph[$end][$start] = $length; // Đồ thị vô hướng
        }

        // Thuật toán Dijkstra đơn giản
        $distances = [];
        $previous = [];
        $visited = [];
        $queue = [];

        // Khởi tạo
        foreach (array_keys($graph) as $node) {
            $distances[$node] = PHP_FLOAT_MAX;
            $previous[$node] = null;
        }
        $distances[$startPoleId] = 0;
        $queue[$startPoleId] = 0;

        while (!empty($queue)) {
            // Tìm node có khoảng cách nhỏ nhất
            $current = array_keys($queue, min($queue))[0];
            unset($queue[$current]);

            if ($current == $endPoleId) {
                break; // Đã tìm thấy đích
            }

            if (isset($visited[$current])) continue;
            $visited[$current] = true;

            // Cập nhật khoảng cách cho các node lân cận
            if (isset($graph[$current])) {
                foreach ($graph[$current] as $neighbor => $weight) {
                    $newDistance = $distances[$current] + $weight;
                    if ($newDistance < $distances[$neighbor]) {
                        $distances[$neighbor] = $newDistance;
                        $previous[$neighbor] = $current;
                        $queue[$neighbor] = $newDistance;
                    }
                }
            }
        }

        // Xây dựng đường đi
        if ($distances[$endPoleId] == PHP_FLOAT_MAX) {
            return null; // Không tìm thấy đường đi
        }

        $path = [];
        $current = $endPoleId;
        while ($current !== null) {
            array_unshift($path, $current);
            $current = $previous[$current];
        }

        // Tạo geometry cho đường đi
        return $this->buildPathGeometry($path, $lines);
    }

    /**
     * Xây dựng geometry cho đường đi
     */
    private function buildPathGeometry($path, $lines)
    {
        $pathCoordinates = [];
        $totalDistance = 0;
        $pathLines = [];

        for ($i = 0; $i < count($path) - 1; $i++) {
            $currentPole = $path[$i];
            $nextPole = $path[$i + 1];

            // Tìm tuyến dây kết nối 2 trụ này
            $line = $lines->first(function($l) use ($currentPole, $nextPole) {
                return ($l->start_pole_id == $currentPole && $l->end_pole_id == $nextPole) ||
                       ($l->start_pole_id == $nextPole && $l->end_pole_id == $currentPole);
            });

            if ($line) {
                $geometry = DB::table('power_lines')
                    ->selectRaw('ST_AsGeoJSON(geom) as geometry')
                    ->where('id', $line->id)
                    ->value('geometry');
                
                $lineGeom = json_decode($geometry);
                $pathCoordinates = array_merge($pathCoordinates, $lineGeom->coordinates);
                $totalDistance += $line->length_km ?? 0;
                $pathLines[] = $line->id;
            }
        }

        return [
            'type' => 'Feature',
            'geometry' => [
                'type' => 'LineString',
                'coordinates' => $pathCoordinates
            ],
            'properties' => [
                'path_type' => 'network',
                'distance_km' => round($totalDistance, 3),
                'path_poles' => $path,
                'path_lines' => $pathLines,
                'pole_count' => count($path),
                'line_count' => count($pathLines),
                'description' => 'Đường đi qua mạng lưới dây điện'
            ]
        ];
    }

    /**
     * Lấy thông tin trụ điện để hiển thị
     */
    public function getPolesForPathfinding()
    {
        $poles = Pole::select('id', 'name', 'code', 'province', 'status')
            ->orderBy('name')
            ->get();

        return response()->json([
            'poles' => $poles
        ]);
    }
} 