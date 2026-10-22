<?php
require_once "db.php";

$data = json_decode(file_get_contents("php://input"), true);

if (!$data || !isset($data['order_id']) || !isset($data['status'])) {
    echo json_encode(["status" => "error", "message" => "Thiếu mã đơn hàng hoặc trạng thái mới."]);
    exit();
}

$order_id = intval($data['order_id']);
$status = trim($data['status']);

$allowed_statuses = ['received', 'preparing', 'delivering', 'completed', 'cancelled'];
if (!in_array($status, $allowed_statuses)) {
    echo json_encode(["status" => "error", "message" => "Trạng thái đơn hàng không hợp lệ."]);
    exit();
}

try {
    $stmt = $conn->prepare("UPDATE orders SET status = ? WHERE id = ?");
    $stmt->execute([$status, $order_id]);

    echo json_encode([
        "status" => "success",
        "message" => "Cập nhật trạng thái đơn #$order_id thành công!",
        "order_id" => $order_id,
        "new_status" => $status
    ]);
} catch (Exception $e) {
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
