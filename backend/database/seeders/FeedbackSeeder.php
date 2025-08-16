<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Feedback;
use App\Models\User;

class FeedbackSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $users = User::all();
        
        if ($users->isEmpty()) {
            // Create some users if they don't exist
            $users = collect([
                User::create([
                    'name' => 'Nguyễn Văn An',
                    'email' => 'user1@example.com',
                    'password' => bcrypt('password123')
                ]),
                User::create([
                    'name' => 'Trần Thị Bình',
                    'email' => 'user2@example.com',
                    'password' => bcrypt('password123')
                ]),
                User::create([
                    'name' => 'Lê Minh Cường',
                    'email' => 'user3@example.com',
                    'password' => bcrypt('password123')
                ])
            ]);
        }

        $userIds = $users->pluck('id')->toArray();

        $feedbacks = [
            [
                'user_id' => $userIds[array_rand($userIds)],
                'title' => 'Giao diện bản đồ cần cải thiện',
                'content' => 'Tôi thấy giao diện bản đồ hiện tại khó sử dụng, các icon quá nhỏ và không rõ ràng. Đề xuất làm to hơn và thêm màu sắc phân biệt.',
                'status' => 'pending',
                'rating' => 4,
                'images' => ['https://www.brpower.coop/power-pole-wires-transformers.jpg'],
                'created_at' => now()->subDays(1),
                'updated_at' => now()->subDays(1)
            ],
            [
                'user_id' => $userIds[array_rand($userIds)],
                'title' => 'Tính năng tìm đường đi rất hữu ích',
                'content' => 'Tôi rất thích tính năng tìm đường đi giữa các trụ điện. Rất tiện lợi cho công việc kiểm tra. Tuy nhiên, hy vọng có thể thêm tính năng lưu lại các tuyến đường thường dùng.',
                'status' => 'reviewed',
                'rating' => 5,
                'images' => [],
                'created_at' => now()->subDays(2),
                'updated_at' => now()->subHours(12)
            ],
            [
                'user_id' => $userIds[array_rand($userIds)],
                'title' => 'Lỗi hiển thị dữ liệu trụ điện',
                'content' => 'Khi tải danh sách trụ điện, đôi khi dữ liệu không hiển thị đầy đủ. Một số trụ bị thiếu thông tin tọa độ.',
                'status' => 'resolved',
                'rating' => 3,
                'images' => ["https://www.brpower.coop/power-pole-wires-transformers.jpg", "https://www.brpower.coop/power-pole-wires-transformers.jpg"],
                'created_at' => now()->subDays(3),
                'updated_at' => now()->subDays(2)
            ],
            [
                'user_id' => $userIds[array_rand($userIds)],
                'title' => 'Đề xuất thêm tính năng báo cáo',
                'content' => 'Mong muốn hệ thống có thêm tính năng báo cáo tự động về tình trạng các trụ điện, tuyến dây. Điều này sẽ giúp quản lý dễ dàng hơn.',
                'status' => 'pending',
                'rating' => 4,
                'images' => [],
                'created_at' => now()->subDays(4),
                'updated_at' => now()->subDays(4)
            ],
            [
                'user_id' => $userIds[array_rand($userIds)],
                'title' => 'Hiệu suất tải dữ liệu chậm',
                'content' => 'Khi truy cập vào trang danh sách trụ điện, thời gian tải dữ liệu khá chậm, đặc biệt khi có nhiều dữ liệu. Đề xuất tối ưu hiệu suất.',
                'status' => 'reviewed',
                'rating' => 2,
                'images' => ["https://www.brpower.coop/power-pole-wires-transformers.jpg"],
                'created_at' => now()->subDays(5),
                'updated_at' => now()->subDays(3)
            ],
            [
                'user_id' => $userIds[array_rand($userIds)],
                'title' => 'Thêm tính năng xuất báo cáo PDF',
                'content' => 'Hy vọng hệ thống có thể xuất báo cáo dưới định dạng PDF để dễ dàng in ấn và lưu trữ.',
                'status' => 'pending',
                'rating' => 5,
                'images' => [],
                'created_at' => now()->subDays(6),
                'updated_at' => now()->subDays(6)
            ],
            [
                'user_id' => $userIds[array_rand($userIds)],
                'title' => 'Giao diện responsive trên mobile',
                'content' => 'Giao diện trên điện thoại di động chưa thật sự tối ưu. Một số button quá nhỏ và khó bấm.',
                'status' => 'resolved',
                'rating' => 3,
                'images' => ['https://www.brpower.coop/power-pole-wires-transformers.jpg'],
                'created_at' => now()->subDays(7),
                'updated_at' => now()->subDays(1)
            ],
            [
                'user_id' => $userIds[array_rand($userIds)],
                'title' => 'Tính năng tìm kiếm nâng cao',
                'content' => 'Đề xuất thêm tính năng tìm kiếm nâng cao với nhiều tiêu chí như khu vực, loại trụ, trạng thái...',
                'status' => 'reviewed',
                'rating' => 4,
                'images' => [],
                'created_at' => now()->subDays(8),
                'updated_at' => now()->subDays(4)
            ]
        ];

        foreach ($feedbacks as $feedbackData) {
            Feedback::create($feedbackData);
        }
    }
}
