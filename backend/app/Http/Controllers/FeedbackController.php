<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class FeedbackController extends Controller
{
    /**
     * Get all feedbacks with pagination
     */
    public function index(Request $request): JsonResponse
    {
        // Fake data for demonstration
        $feedbacks = [
            [
                'id' => 1,
                'user_id' => 1,
                'user_name' => 'Nguyễn Văn An',
                'title' => 'Giao diện bản đồ cần cải thiện',
                'content' => 'Tôi thấy giao diện bản đồ hiện tại khó sử dụng, các icon quá nhỏ và không rõ ràng. Đề xuất làm to hơn và thêm màu sắc phân biệt.',
                'status' => 'pending',
                'rating' => 4,
                'images' => ['/api/placeholder/200/150'],
                'created_at' => '2025-01-15 10:30:00',
                'updated_at' => '2025-01-15 10:30:00'
            ],
            [
                'id' => 2,
                'user_id' => 2,
                'user_name' => 'Trần Thị Bình',
                'title' => 'Tính năng tìm đường đi rất hữu ích',
                'content' => 'Tôi rất thích tính năng tìm đường đi giữa các trụ điện. Rất tiện lợi cho công việc kiểm tra. Tuy nhiên, hy vọng có thể thêm tính năng lưu lại các tuyến đường thường dùng.',
                'status' => 'reviewed',
                'rating' => 5,
                'images' => [],
                'created_at' => '2025-01-14 14:20:00',
                'updated_at' => '2025-01-15 09:15:00'
            ],
            [
                'id' => 3,
                'user_id' => 3,
                'user_name' => 'Lê Minh Cường',
                'title' => 'Lỗi hiển thị dữ liệu trụ điện',
                'content' => 'Khi tải danh sách trụ điện, đôi khi dữ liệu không hiển thị đầy đủ. Một số trụ bị thiếu thông tin tọa độ.',
                'status' => 'resolved',
                'rating' => 3,
                'images' => ['/api/placeholder/200/150', '/api/placeholder/200/150'],
                'created_at' => '2025-01-13 16:45:00',
                'updated_at' => '2025-01-14 11:30:00'
            ],
            [
                'id' => 4,
                'user_id' => 4,
                'user_name' => 'Phạm Thị Dung',
                'title' => 'Đề xuất thêm tính năng báo cáo',
                'content' => 'Mong muốn hệ thống có thêm tính năng báo cáo tự động về tình trạng các trụ điện, tuyến dây. Điều này sẽ giúp quản lý dễ dàng hơn.',
                'status' => 'pending',
                'rating' => 4,
                'images' => [],
                'created_at' => '2025-01-12 08:15:00',
                'updated_at' => '2025-01-12 08:15:00'
            ],
            [
                'id' => 5,
                'user_id' => 5,
                'user_name' => 'Hoàng Văn Em',
                'title' => 'Hiệu suất tải dữ liệu chậm',
                'content' => 'Khi truy cập vào trang danh sách trụ điện, thời gian tải dữ liệu khá chậm, đặc biệt khi có nhiều dữ liệu. Đề xuất tối ưu hiệu suất.',
                'status' => 'reviewed',
                'rating' => 2,
                'images' => ['/api/placeholder/200/150'],
                'created_at' => '2025-01-11 13:25:00',
                'updated_at' => '2025-01-12 10:45:00'
            ]
        ];

        // Apply pagination
        $page = $request->get('page', 1);
        $pageSize = $request->get('pageSize', 10);
        $offset = ($page - 1) * $pageSize;
        
        $paginatedFeedbacks = array_slice($feedbacks, $offset, $pageSize);

        return response()->json([
            'success' => true,
            'data' => $paginatedFeedbacks,
            'pagination' => [
                'current' => $page,
                'pageSize' => $pageSize,
                'total' => count($feedbacks)
            ]
        ]);
    }

    /**
     * Store a new feedback
     */
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'required|string',
            'rating' => 'nullable|integer|min:1|max:5',
            'images' => 'nullable|array',
            'images.*' => 'string' // URLs of uploaded images
        ]);

        // In real implementation, you would save to database
        $feedback = [
            'id' => rand(1000, 9999), // Generate fake ID
            'user_id' => auth()->id() ?? 1, // Current user ID
            'user_name' => auth()->user()->name ?? 'Người dùng hiện tại',
            'title' => $request->input('title'),
            'content' => $request->input('content'),
            'status' => 'pending',
            'rating' => $request->input('rating', 5),
            'images' => $request->input('images', []),
            'created_at' => now()->format('Y-m-d H:i:s'),
            'updated_at' => now()->format('Y-m-d H:i:s')
        ];

        return response()->json([
            'success' => true,
            'message' => 'Feedback đã được gửi thành công',
            'data' => $feedback
        ], 201);
    }

    /**
     * Show specific feedback
     */
    public function show($id): JsonResponse
    {
        // In real implementation, you would fetch from database
        $feedback = [
            'id' => $id,
            'user_id' => 1,
            'user_name' => 'Nguyễn Văn An',
            'title' => 'Chi tiết feedback ' . $id,
            'content' => 'Nội dung chi tiết của feedback với ID ' . $id,
            'status' => 'pending',
            'rating' => 4,
            'images' => ['/api/placeholder/200/150'],
            'created_at' => now()->subDays(rand(1, 30))->format('Y-m-d H:i:s'),
            'updated_at' => now()->subDays(rand(0, 5))->format('Y-m-d H:i:s')
        ];

        return response()->json([
            'success' => true,
            'data' => $feedback
        ]);
    }

    /**
     * Update feedback status
     */
    public function updateStatus(Request $request, $id): JsonResponse
    {
        $request->validate([
            'status' => 'required|in:pending,reviewed,resolved'
        ]);

        // In real implementation, you would update in database
        $feedback = [
            'id' => $id,
            'status' => $request->input('status'),
            'updated_at' => now()->format('Y-m-d H:i:s')
        ];

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật trạng thái feedback thành công',
            'data' => $feedback
        ]);
    }

    /**
     * Upload feedback images
     */
    public function uploadImage(Request $request): JsonResponse
    {
        $request->validate([
            'image' => 'required|image|mimes:jpeg,png,jpg,gif|max:2048'
        ]);

        // In real implementation, you would save the file and return the URL
        $imageUrl = '/storage/feedback/' . time() . '_' . $request->file('image')->getClientOriginalName();

        return response()->json([
            'success' => true,
            'message' => 'Tải lên hình ảnh thành công',
            'data' => [
                'url' => $imageUrl,
                'name' => $request->file('image')->getClientOriginalName()
            ]
        ]);
    }

    /**
     * Get feedback statistics
     */
    public function statistics(): JsonResponse
    {
        $stats = [
            'total' => 25,
            'pending' => 8,
            'reviewed' => 10,
            'resolved' => 7,
            'average_rating' => 4.2,
            'recent_count' => 5 // Feedback in last 7 days
        ];

        return response()->json([
            'success' => true,
            'data' => $stats
        ]);
    }
}
