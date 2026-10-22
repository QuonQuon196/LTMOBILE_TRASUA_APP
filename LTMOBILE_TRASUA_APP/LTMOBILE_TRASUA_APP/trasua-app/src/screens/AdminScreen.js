import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Cấu hình URL API
const BASE_URL = Platform.select({
  android: 'http://10.0.2.2:8080/trasua_api',
  default: 'http://localhost:8080/trasua_api',
});

const STATUS_MAP = {
  received: { label: 'Đã nhận đơn', color: '#e67e22', next: 'preparing', nextLabel: 'Bắt đầu pha chế' },
  preparing: { label: 'Đang pha chế', color: '#2980b9', next: 'delivering', nextLabel: 'Giao cho shipper' },
  delivering: { label: 'Đang giao hàng', color: '#8e44ad', next: 'completed', nextLabel: 'Xác nhận đã giao' },
  completed: { label: 'Hoàn thành', color: '#27ae60', next: null, nextLabel: null },
  cancelled: { label: 'Đã hủy', color: '#e74c3c', next: null, nextLabel: null },
};

export default function AdminScreen() {
  const [stats, setStats] = useState({ total_revenue: 0, total_orders: 0, pending_orders: 0 });
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('all'); // all | pending | completed

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/get_admin_stats.php`);
      const json = await res.json();
      if (json.status === 'success') {
        setStats({
          total_revenue: json.data.total_revenue || 0,
          total_orders: json.data.total_orders || 0,
          pending_orders: json.data.pending_orders || 0,
        });
        setOrders(json.data.orders || []);
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Lỗi', 'Không thể nạp dữ liệu quản trị.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`${BASE_URL}/update_order_status.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderId, status: newStatus }),
      });
      const json = await res.json();
      if (json.status === 'success') {
        // Cập nhật state nội bộ
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
        fetchAdminData();
      } else {
        Alert.alert('Lỗi', json.message || 'Không thể cập nhật trạng thái.');
      }
    } catch (err) {
      Alert.alert('Lỗi mạng', 'Không thể kết nối đến máy chủ.');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (selectedFilter === 'pending') return o.status === 'received' || o.status === 'preparing';
    if (selectedFilter === 'delivering') return o.status === 'delivering';
    if (selectedFilter === 'completed') return o.status === 'completed';
    return true;
  });

  return (
    <View style={styles.container}>
      {/* 1. Header Quản lý */}
      <View style={styles.headerBar}>
        <View>
          <Text style={styles.headerTitle}>Quản Lý Quán Trà Sữa</Text>
          <Text style={styles.headerSub}>Bảng điều khiển đơn hàng thời gian thực</Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchAdminData}>
          <Ionicons name="refresh" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* 2. Thẻ Thống kê nhanh */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { borderLeftColor: '#27ae60' }]}>
          <Text style={styles.statLabel}>Doanh Thu</Text>
          <Text style={[styles.statValue, { color: '#27ae60' }]}>
            {Number(stats.total_revenue).toLocaleString('vi-VN')} đ
          </Text>
        </View>

        <View style={[styles.statCard, { borderLeftColor: '#2980b9' }]}>
          <Text style={styles.statLabel}>Tổng Đơn</Text>
          <Text style={[styles.statValue, { color: '#2980b9' }]}>{stats.total_orders}</Text>
        </View>

        <View style={[styles.statCard, { borderLeftColor: '#e67e22' }]}>
          <Text style={styles.statLabel}>Cần Xử Lý</Text>
          <Text style={[styles.statValue, { color: '#e67e22' }]}>{stats.pending_orders}</Text>
        </View>
      </View>

      {/* 3. Bộ lọc trạng thái */}
      <View style={styles.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'all', label: 'Tất cả đơn' },
            { key: 'pending', label: 'Cần làm (Đang chờ)' },
            { key: 'delivering', label: 'Đang giao' },
            { key: 'completed', label: 'Đã hoàn thành' },
          ].map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, selectedFilter === f.key && styles.filterChipActive]}
              onPress={() => setSelectedFilter(f.key)}
            >
              <Text
                style={[styles.filterChipText, selectedFilter === f.key && styles.filterChipTextActive]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#d35400" />
          <Text style={{ marginTop: 8, color: '#777' }}>Đang tải danh sách đơn hàng...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={{ fontSize: 40 }}>📦</Text>
              <Text style={styles.emptyText}>Không có đơn hàng nào ở mục này.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const statusConfig = STATUS_MAP[item.status] || STATUS_MAP.received;
            const isUpdating = updatingId === item.id;

            return (
              <View style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <View>
                    <Text style={styles.orderId}>Đơn #{item.id}</Text>
                    <Text style={styles.orderTime}>{item.created_at}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusConfig.color }]}>
                    <Text style={styles.statusBadgeText}>{statusConfig.label}</Text>
                  </View>
                </View>

                {/* Thông tin khách hàng */}
                <View style={styles.customerBox}>
                  <Text style={styles.customerText}>
                    👤 <Text style={{ fontWeight: '700' }}>{item.customer_name}</Text> - 📞{' '}
                    <Text style={{ color: '#2980b9', fontWeight: '700' }}>{item.customer_phone}</Text>
                  </Text>
                  <Text style={styles.customerText}>📍 {item.delivery_address}</Text>
                  {item.note ? (
                    <Text style={styles.noteText}>📝 {item.note}</Text>
                  ) : null}
                  <Text style={styles.payText}>
                    Phương thức:{' '}
                    <Text style={{ fontWeight: '700', color: item.payment_method === 'VIETQR' ? '#2980b9' : '#27ae60' }}>
                      {item.payment_method === 'VIETQR' ? 'Chuyển khoản VietQR' : 'Tiền mặt (COD)'}
                    </Text>
                  </Text>
                </View>

                {/* Chi tiết các món */}
                <View style={styles.itemsBox}>
                  {item.items?.map((sub, idx) => (
                    <View key={idx} style={styles.itemRow}>
                      <Text style={styles.itemNameText}>
                        • {sub.product_name} ({sub.size}) x{sub.quantity}
                      </Text>
                      <Text style={styles.itemPriceText}>
                        {Number(sub.subtotal).toLocaleString('vi-VN')} đ
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Tổng tiền & Nút đổi trạng thái */}
                <View style={styles.orderFooter}>
                  <View>
                    <Text style={styles.totalLabel}>Tổng tiền:</Text>
                    <Text style={styles.totalValue}>
                      {Number(item.total_amount).toLocaleString('vi-VN')} đ
                    </Text>
                  </View>

                  <View style={styles.actionBtnGroup}>
                    {statusConfig.next && (
                      <TouchableOpacity
                        style={[styles.nextStatusBtn, isUpdating && { opacity: 0.6 }]}
                        onPress={() => handleUpdateStatus(item.id, statusConfig.next)}
                        disabled={isUpdating}
                      >
                        {isUpdating ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <Text style={styles.nextStatusText}>👉 {statusConfig.nextLabel}</Text>
                        )}
                      </TouchableOpacity>
                    )}

                    {item.status !== 'completed' && item.status !== 'cancelled' && (
                      <TouchableOpacity
                        style={styles.cancelBtn}
                        onPress={() => {
                          Alert.alert('Xác nhận', 'Bạn có chắc chắn muốn hủy đơn hàng này?', [
                            { text: 'Không' },
                            {
                              text: 'Hủy đơn',
                              style: 'destructive',
                              onPress: () => handleUpdateStatus(item.id, 'cancelled'),
                            },
                          ]);
                        }}
                      >
                        <Text style={styles.cancelBtnText}>Hủy</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f8', padding: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#2c3e50' },
  headerSub: { fontSize: 11, color: '#7f8c8d' },
  refreshBtn: {
    backgroundColor: '#d35400',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Stats
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    marginHorizontal: 3,
    borderLeftWidth: 4,
    elevation: 2,
  },
  statLabel: { fontSize: 10, color: '#888', fontWeight: '700' },
  statValue: { fontSize: 14, fontWeight: '800', marginTop: 3 },

  // Filters
  filterRow: { marginBottom: 10 },
  filterChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e1e2e6',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
  },
  filterChipActive: { backgroundColor: '#2c3e50', borderColor: '#2c3e50' },
  filterChipText: { fontSize: 11, color: '#555', fontWeight: '600' },
  filterChipTextActive: { color: '#fff', fontWeight: '700' },

  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#888', fontSize: 13, marginTop: 8 },

  // Order Card
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
    paddingBottom: 6,
  },
  orderId: { fontSize: 15, fontWeight: '800', color: '#2c3e50' },
  orderTime: { fontSize: 11, color: '#999', marginTop: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  statusBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },

  customerBox: {
    backgroundColor: '#fbfbfb',
    borderRadius: 8,
    padding: 8,
    marginVertical: 6,
  },
  customerText: { fontSize: 12, color: '#444', marginVertical: 1 },
  noteText: { fontSize: 11, color: '#e67e22', fontStyle: 'italic', marginTop: 2 },
  payText: { fontSize: 11, color: '#666', marginTop: 2 },

  itemsBox: { marginVertical: 4 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  itemNameText: { fontSize: 12, color: '#333' },
  itemPriceText: { fontSize: 12, fontWeight: '700', color: '#d35400' },

  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f1f1',
    paddingTop: 8,
    marginTop: 6,
  },
  totalLabel: { fontSize: 10, color: '#888' },
  totalValue: { fontSize: 15, fontWeight: '800', color: '#d35400' },

  actionBtnGroup: { flexDirection: 'row', alignItems: 'center' },
  nextStatusBtn: {
    backgroundColor: '#d35400',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  nextStatusText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  cancelBtn: {
    backgroundColor: '#f8d7da',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
    marginLeft: 6,
  },
  cancelBtnText: { color: '#721c24', fontSize: 11, fontWeight: '700' },
});
