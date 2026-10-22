# 🧋 DỰ ÁN APP ĐẶT TRÀ SỮA (LTMOBILE_TRASUA_APP)
> Đồ án môn Lập Trình Mobile - Ứng dụng đặt trà sữa kèm Backend PHP & MySQL

---

## 📂 Cấu trúc dự án
- `LTMOBILE_TRASUA_APP/LTMOBILE_TRASUA_APP/trasua-app/`: Ứng dụng di động React Native (Expo).
- `trasua_api/trasua_api/`: Backend PHP (API) & file cơ sở dữ liệu `trasua_db.sql`.

---

## 🚀 Hướng dẫn bạn của bạn chạy bài trên máy mới (3 Bước)

### Bước 1: Cài đặt & Khởi động Backend (XAMPP)
1. Mở **XAMPP Control Panel**, bấm **Start** cả **Apache** và **MySQL**.
   *(Lưu ý: Nếu Apache chạy cổng 8080 thì giữ nguyên, hoặc chỉnh port tương ứng).*
2. Mở trình duyệt vào `http://localhost/phpmyadmin` (hoặc `http://localhost:8080/phpmyadmin`).
3. Tạo database tên: `trasua_db` (bảng mã `utf8mb4_unicode_ci`).
4. Nhập (Import) file SQL:
   `trasua_api/trasua_api/trasua_db.sql` vào database `trasua_db`.
5. Sao chép toàn bộ thư mục `trasua_api` vào thư mục `htdocs` của XAMPP:
   `C:\xampp\htdocs\trasua_api\`

### Bước 2: Cài đặt thư viện cho Ứng dụng
1. Mở Terminal / PowerShell và di chuyển vào thư mục ứng dụng:
   ```bash
   cd "LTMOBILE_TRASUA_APP/LTMOBILE_TRASUA_APP/trasua-app"
   ```
2. Cài đặt các thư viện (node_modules):
   ```bash
   npm install
   ```

### Bước 3: Khởi chạy ứng dụng
Chạy ứng dụng trên trình duyệt web:
```bash
npx expo start --web
```
Hoặc chạy trên máy ảo Android:
```bash
npx expo start --android
```

---

## ✨ Các tính năng nổi bật trong dự án
- 📱 **Thanh toán VietQR động**: Tự động sinh mã QR ngân hàng có sẵn số tiền & nội dung đơn hàng.
- 🎲 **Mini-game "Hôm nay uống gì?"**: Vòng quay ngẫu nhiên chọn món + tặng voucher 20k.
- ❤️ **Món yêu thích**: Thả tim và lọc xem các món yêu thích.
- 🛵 **Theo dõi tiến trình đơn hàng (Live Timeline)**: Đã nhận ➔ Đang pha ➔ Đang giao ➔ Hoàn thành.
- 🎁 **Tích điểm thành viên**: 10k = 1 điểm, tích lũy nhận voucher.
- 🏷️ **Banner Carousel & Huy hiệu Hot/New**: Giao diện đẹp mắt, chuẩn UI/UX.
- 👨‍💼 **Bảng điều khiển Quản lý (Admin)**: Xem thống kê doanh thu và đổi trạng thái đơn 1 chạm.
