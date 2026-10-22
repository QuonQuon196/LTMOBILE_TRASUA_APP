-- =============================================
-- CƠ SỞ DỮ LIỆU TRÀ SỮA (trasua_db) - NÂNG CẤP TOÀN DIỆN
-- =============================================

CREATE DATABASE IF NOT EXISTS trasua_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE trasua_db;

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- Tắt kiểm tra khóa ngoại để drop các bảng cũ
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS toppings;
DROP TABLE IF EXISTS members;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Bảng danh mục
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bảng sản phẩm
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    base_price DECIMAL(10, 0) NOT NULL DEFAULT 0,
    image_url VARCHAR(500),
    is_bestseller TINYINT(1) DEFAULT 0,
    is_new TINYINT(1) DEFAULT 0,
    rating DECIMAL(2, 1) DEFAULT 4.9,
    rating_count INT DEFAULT 30,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Bảng toppings
CREATE TABLE toppings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price DECIMAL(10, 0) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bảng thành viên tích điểm
CREATE TABLE members (
    phone VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    points INT DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bảng đơn hàng (có trạng thái & phương thức thanh toán)
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    delivery_address VARCHAR(255) NOT NULL,
    note TEXT,
    total_amount DECIMAL(12, 0) NOT NULL DEFAULT 0,
    discount DECIMAL(12, 0) NOT NULL DEFAULT 0,
    payment_method VARCHAR(50) DEFAULT 'COD',
    status VARCHAR(50) DEFAULT 'received',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bảng chi tiết đơn hàng
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    size VARCHAR(10) DEFAULT 'M',
    toppings_text TEXT,
    quantity INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 0) NOT NULL DEFAULT 0,
    subtotal DECIMAL(12, 0) NOT NULL DEFAULT 0,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dữ liệu danh mục
INSERT INTO categories (id, name) VALUES
(1, 'Trà Sữa Truyền Thống'),
(2, 'Trà Trái Cây Tươi'),
(3, 'Cà Phê & Macchiato'),
(4, 'Đá Xay & Sinh Tố');

-- Dữ liệu Topping
INSERT INTO toppings (id, name, price) VALUES
(1, 'Trân châu đen hoàng gia', 5000),
(2, 'Trân châu trắng 3Q', 7000),
(3, 'Thạch dừa giòn', 5000),
(4, 'Pudding trứng thơm béo', 8000),
(5, 'Kem Cheese Macchiato', 10000),
(6, 'Thạch củ năng tươi', 8000);

-- Dữ liệu Sản phẩm (có Best Seller, Món mới, Rating)
INSERT INTO products (id, category_id, name, description, base_price, image_url, is_bestseller, is_new, rating, rating_count) VALUES
(1, 1, 'Trà Sữa Trân Châu Đường Đen', 'Vị trà đậm đà kết hợp sữa thơm béo và sốt đường đen thơm lừng ngọt ngào.', 35000, 'https://images.unsplash.com/photo-1558857563-b37fe4355322?w=500&auto=format&fit=crop&q=60', 1, 0, 4.9, 128),
(2, 1, 'Trà Sữa Ô Long Nướng', 'Vị trà Ô Long rang thơm ngát, hòa quyện sữa tươi thanh nhẹ tạo cảm giác cuốn hút.', 38000, 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=500&auto=format&fit=crop&q=60', 1, 0, 4.8, 95),
(3, 1, 'Trà Sữa Matcha Nhật Bản', 'Matcha Uji thơm mát kết hợp sữa béo ngậy chuẩn phong cách Nhật.', 42000, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500&auto=format&fit=crop&q=60', 0, 1, 4.7, 46),
(4, 2, 'Trà Đào Cam Sả Tươi Mát', 'Thanh mát giải nhiệt ngày hè với miếng đào giòn ngọt và hương sả ngát thơm.', 39000, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=60', 1, 0, 4.9, 112),
(5, 2, 'Trà Vải Hoa Lài', 'Hương hoa lài thoang thoảng kết hợp quả vải thiều mọng nước ngọt thanh dịu mát.', 37000, 'https://images.unsplash.com/photo-1556881286-fc6915169721?w=500&auto=format&fit=crop&q=60', 0, 1, 4.8, 38),
(6, 2, 'Trà Chanh Dây Kim Quất', 'Vị chua ngọt bùng nổ vị giác, giàu Vitamin C tăng cường đề kháng.', 32000, 'https://images.unsplash.com/photo-1534353436294-0dbd4bdac845?w=500&auto=format&fit=crop&q=60', 0, 0, 4.6, 52),
(7, 3, 'Cà Phê Muối Đặc Biệt', 'Sự kết hợp hoàn hảo giữa cà phê robusta Đắk Lắk và lớp kem mặn béo mịn.', 32000, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&auto=format&fit=crop&q=60', 1, 0, 4.9, 87),
(8, 3, 'Bạc Xỉu Sữa Tươi 3 Tầng', 'Thơm ngon, dễ uống với lượng cà phê vừa phải hòa quyện cùng sữa đặc và sữa tươi.', 28000, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500&auto=format&fit=crop&q=60', 0, 0, 4.7, 64),
(9, 4, 'Đá Xay Chocolate Cookie', 'Bánh oreo xay nhuyễn cùng chocolate Bỉ phủ kem tươi béo ngậy.', 45000, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&auto=format&fit=crop&q=60', 0, 1, 4.8, 73);

-- Dữ liệu thành viên mẫu
INSERT INTO members (phone, name, points) VALUES
('0901234567', 'Nguyễn Văn A', 150),
('0987654321', 'Trần Thị B', 80);

-- Đơn hàng mẫu ban đầu để Admin và Khách có dữ liệu xem ngay
INSERT INTO orders (id, customer_name, customer_phone, delivery_address, note, total_amount, discount, payment_method, status, created_at) VALUES
(1001, 'Nguyễn Văn A', '0901234567', 'Khu B, KTX ĐH DNTU, Biên Hòa', 'Ít đá giúp em nhé', 73000, 20000, 'VIETQR', 'preparing', NOW() - INTERVAL 15 MINUTE),
(1002, 'Trần Thị B', '0987654321', 'Phòng 204, Dãy 3, Biên Hòa', 'Giao trước 11h30', 45000, 0, 'COD', 'received', NOW() - INTERVAL 5 MINUTE);

INSERT INTO order_items (order_id, product_name, size, toppings_text, quantity, unit_price, subtotal) VALUES
(1001, 'Trà Sữa Trân Châu Đường Đen', 'L', 'Đá: 50% | Đường: 70% | Topping: Trân châu đen hoàng gia, Kem Cheese Macchiato', 1, 51000, 51000),
(1001, 'Cà Phê Muối Đặc Biệt', 'M', 'Mặc định', 1, 32000, 32000),
(1002, 'Đá Xay Chocolate Cookie', 'M', 'Mặc định', 1, 45000, 45000);
