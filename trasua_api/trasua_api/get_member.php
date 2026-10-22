<?php
require_once "db.php";

$phone = isset($_GET['phone']) ? trim($_GET['phone']) : '';

if (empty($phone)) {
    echo json_encode(["status" => "error", "message" => "Vui lòng cung cấp số điện thoại."]);
    exit();
}

try {
    $stmt = $conn->prepare("SELECT * FROM members WHERE phone = ?");
    $stmt->execute([$phone]);
    $member = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($member) {
        echo json_encode(["status" => "success", "data" => $member]);
    } else {
        echo json_encode([
            "status" => "success",
            "data" => [
                "phone" => $phone,
                "name" => "Khách hàng mới",
                "points" => 0
            ]
        ]);
    }
} catch (Exception $e) {
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
