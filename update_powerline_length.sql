-- Script cập nhật chiều dài tuyến điện (length_km) từ dữ liệu geometry
-- Chạy lệnh này trong PostgreSQL để tính toán và cập nhật chiều dài cho tất cả tuyến điện

-- Cập nhật chiều dài cho tất cả tuyến điện
UPDATE power_lines 
SET length_km = ST_Length(geom::geography) / 1000
WHERE geom IS NOT NULL;

-- Hiển thị kết quả sau khi cập nhật
SELECT 
    id,
    name,
    voltage_level,
    length_km,
    ST_Length(geom::geography) / 1000 as calculated_length_km
FROM power_lines 
WHERE geom IS NOT NULL
ORDER BY id;

-- Thống kê tổng chiều dài theo mức điện áp
SELECT 
    voltage_level,
    COUNT(*) as so_tuyen,
    SUM(length_km) as tong_chieu_dai_km,
    AVG(length_km) as chieu_dai_trung_binh_km
FROM power_lines 
WHERE length_km IS NOT NULL
GROUP BY voltage_level
ORDER BY voltage_level;

-- Thống kê tổng quan
SELECT 
    COUNT(*) as tong_so_tuyen,
    SUM(length_km) as tong_chieu_dai_km,
    AVG(length_km) as chieu_dai_trung_binh_km,
    MIN(length_km) as chieu_dai_nho_nhat_km,
    MAX(length_km) as chieu_dai_lon_nhat_km
FROM power_lines 
WHERE length_km IS NOT NULL; 