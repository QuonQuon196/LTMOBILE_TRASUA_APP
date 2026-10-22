<?php
require_once "db.php";

try {
    // 1. Tổng doanh thu (không tính đơn đã hủy)
    $stmt_rev = $conn->query("SELECT COALESCE(SUM(total_amount), 0) AS total_revenue FROM orders WHERE status != 'cancelled'");
    $total_revenue = $stmt_rev->fetch(PDO::FETCH_ASSOC)['total_revenue'];

    // 2. Tổng số đơn hàng
    $stmt_cnt = $conn->query("SELECT COUNT(*) AS total_orders FROM orders");
    $total_orders = $stmt_cnt->fetch(PDO::FETCH_ASSOC)['total_orders'];

    // 3. Đơn cần xử lý (received hoặc preparing)
    $stmt_pending = $conn->query("SELECT COUNT(*) AS pending_orders FROM orders WHERE status IN ('received', 'preparing')");
    $pending_orders = $stmt_pending->fetch(PDO::FETCH_ASSOC)['pending_orders'];

    // 4. Danh sách tất cả đơn hàng kèm chi tiết món
    $stmt_orders = $conn->query("SELECT * FROM orders ORDER BY created_at DESC");
    $orders = $stmt_orders->fetchAll(PDO::FETCH_ASSOC);

    foreach ($orders as &$order) {
        $stmt_items = $conn->prepare("SELECT * FROM order_items WHERE order_id = ?");
        $stmt_items->execute([$order['id']]);
        $order['items'] = $stmt_items->fetchAll(PDO::FETCH_ASSOC);
    }

    echo json_encode([
        "status" => "success",
        "data" => [
            "total_revenue" => intval($total_revenue),
            "total_orders" => intval($total_orders),
            "pending_orders" => intval($pending_orders),
            "orders" => $orders
        ]
    ]);
} catch (Exception $e) {
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
