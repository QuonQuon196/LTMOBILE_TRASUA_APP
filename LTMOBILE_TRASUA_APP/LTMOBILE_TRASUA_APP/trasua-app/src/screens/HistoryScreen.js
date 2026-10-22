import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Cấu hình URL API
const BASE_URL = Platform.select({
  android: 'http://10.0.2.2:8080/trasua_api',
  default: 'http://localhost:8080/trasua_api',
});

const STATUS_STEPS = [
  { key: 'received', title: 'Đã nhận', icon: 'receipt-outline' },
  { key: 'preparing', title: 'Pha chế', icon: 'cafe-outline' },
  { key: 'delivering', title: 'Đang giao', icon: 'bicycle-outline' },
  { key: 'completed', title: 'Hoàn thành', icon: 'checkmark-circle-outline' },
];

function getStatusIndex(status) {
  switch (status) {
    case 'received':
      return 0;
    case 'preparing':
      return 1;
    case 'delivering':
      return 2;
    case 'completed':
      return 3;
    default:
      return 0;
  }
}

export default function HistoryScreen({ route }) {
  const [phone, setPhone] = useState(route.params?.phone || '0901234567');
  const [orders, setOrders] = useState([]);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(false);

  // QR Modal xem lại
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [activeQrOrder, setActiveQrOrder] = useState(null);

  useEffect(() => {
    if (route.params?.phone) {
      setPhone(route.params.phone);
    }
    fetchOrdersAndMember(route.params?.phone || phone);
  }, [route.params?.phone]);

  const fetchOrdersAndMember = async (targetPhone) => {
    const searchPhone = (targetPhone || phone).trim();
    if (!searchPhone) return;

    setLoading(true);
    try {
      // 1. Lấy đơn hàng
      const resOrders = await fetch(`${BASE_URL}/get_orders.php?phone=${searchPhone}`);
      const jsonOrders = await resOrders.json();
      if (jsonOrders.status === 'success') {
        setOrders(jsonOrders.data || []);
      }

      // 2. Lấy thông tin điểm thành viên
      const resMember = await fetch(`${BASE_URL}/get_member.php?phone=${searchPhone}`);
      const jsonMember = await resMember.json();
      if (jsonMember.status === 'success') {
        setMember(jsonMember.data);
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Lỗi', 'Không thể kết nối đến máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  const renderTimeline = (currentStatus) => {
    if (currentStatus === 'cancelled') {
      return (
        <View style={styles.cancelledBox}>
          <Ionicons name="close-circle" size={16} color="#e74c3c" />
          <Text style={styles.cancelledText}>Đơn hàng này đã bị hủy</Text>
        </View>
      );
    }

    const currentIdx = getStatusIndex(currentStatus);

    return (
      <View style={styles.timelineContainer}>
        {STATUS_STEPS.map((step, idx) => {
          const isPassed = idx <= currentIdx;
          const isCurrent = idx === currentIdx;

          return (
            <React.Fragment key={step.key}>
              <View style={styles.timelineStep}>
                <View
                  style={[
                    styles.stepCircle,
                    isPassed && styles.stepCircleActive,
                    isCurrent && styles.stepCircleCurrent,
                  ]}
                >
                  <Ionicons
                    name={step.icon}
                    size={14}
                    color={isPassed ? '#fff' : '#aaa'}
                  />
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    isPassed && styles.stepLabelActive,
                    isCurrent && { fontWeight: '800' },
                  ]}
                >
                  {step.title}
                </Text>
              </View>

              {idx < STATUS_STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepLine,
                    idx < currentIdx && styles.stepLineActive,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* 1. Thanh tra cứu số điện thoại */}
      <View style={styles.searchBox}>
        <TextInput
          placeholder="Nhập số điện thoại để tra cứu đơn..."
          keyboardType="phone-pad"
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
        />
        <TouchableOpacity style={styles.searchBtn} onPress={() => fetchOrdersAndMember(phone)}>
          <Ionicons name="search" size={16} color="#fff" style={{ marginRight: 4 }} />
          <Text style={styles.searchBtnText}>Tra cứu</Text>
        </TouchableOpacity>
      </View>

      {/* 2. Thẻ thành viên tích điểm */}
      {member && (
        <View style={styles.memberCard}>
          <View style={styles.memberCardHeader}>
            <View>
              <Text style={styles.memberGreeting}>Khách Hàng Thân Thiết</Text>
              <Text style={styles.memberName}>{member.name || 'Quý khách'}</Text>
            </View>
            <View style={styles.pointsBadge}>
              <Ionicons name="trophy" size={16} color="#f1c40f" />
              <Text style={styles.pointsText}>{member.points || 0} điểm</Text>
            </View>
          </View>
          <Text style={styles.memberPerk}>
            💡 Mẹo: Tích đủ 50 điểm nhận voucher giảm 20k (Nhập mã: DNTU)
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#d35400" />
          <Text style={{ marginTop: 8, color: '#777' }}>Đang tra cứu đơn hàng...</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            orders.length > 0 ? (
              <Text style={styles.listHeaderTitle}>Lịch Sử & Tiến Trình Đơn Hàng ({orders.length})</Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={{ fontSize: 44, marginBottom: 8 }}>📜</Text>
              <Text style={styles.emptyTitle}>Chưa tìm thấy đơn hàng nào</Text>
              <Text style={styles.emptySub}>
                Vui lòng nhập số điện thoại bạn đã dùng khi đặt hàng để tra cứu tiến trình nhé!
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.orderCard}>
              {/* Header đơn */}
              <View style={styles.orderHeader}>
                <View>
                  <Text style={styles.orderId}>Đơn hàng #{item.id}</Text>
                  <Text style={styles.orderDate}>{item.created_at}</Text>
                </View>
                <View
                  style={[
                    styles.paymentBadge,
                    item.payment_method === 'VIETQR' ? styles.vietqrBadge : styles.codBadge,
                  ]}
                >
                  <Text
                    style={[
                      styles.paymentBadgeText,
                      item.payment_method === 'VIETQR' ? { color: '#2980b9' } : { color: '#27ae60' },
                    ]}
                  >
                    {item.payment_method === 'VIETQR' ? '💳 VIETQR' : '💵 TIỀN MẶT'}
                  </Text>
                </View>
              </View>

              {/* Tiến trình đơn hàng (Live Timeline) */}
              {renderTimeline(item.status)}

              {/* Thông tin người nhận */}
              <View style={styles.customerBox}>
                <Text style={styles.customerText}>
                  👤 <Text style={{ fontWeight: '700' }}>{item.customer_name}</Text> ({item.customer_phone})
                </Text>
                <Text style={styles.customerText}>📍 {item.delivery_address}</Text>
                {item.note ? <Text style={styles.noteText}>📝 {item.note}</Text> : null}
              </View>

              {/* Danh sách món */}
              <View style={styles.itemList}>
                {item.items &&
                  item.items.map((subItem, idx) => (
                    <View key={idx} style={styles.itemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemName}>
                          {subItem.product_name} (Size {subItem.size}) x{subItem.quantity}
                        </Text>
                        <Text style={styles.itemOptionsText}>{subItem.toppings_text}</Text>
                      </View>
                      <Text style={styles.itemPrice}>
                        {Number(subItem.subtotal).toLocaleString('vi-VN')} đ
                      </Text>
                    </View>
                  ))}
              </View>

              {/* Footer tổng tiền & Hành động */}
              <View style={styles.orderFooter}>
                <View>
                  {Number(item.discount) > 0 && (
                    <Text style={styles.discountText}>
                      Đã giảm: -{Number(item.discount).toLocaleString('vi-VN')} đ
                    </Text>
                  )}
                  <Text style={styles.orderTotal}>
                    Tổng: {Number(item.total_amount).toLocaleString('vi-VN')} đ
                  </Text>
                </View>

                {/* Nếu thanh toán VietQR và đơn chưa hoàn thành, cho phép mở lại mã QR */}
                {item.payment_method === 'VIETQR' && item.status !== 'completed' && (
                  <TouchableOpacity
                    style={styles.reopenQrBtn}
                    onPress={() => {
                      setActiveQrOrder(item);
                      setQrModalVisible(true);
                    }}
                  >
                    <Ionicons name="qr-code" size={14} color="#fff" />
                    <Text style={styles.reopenQrText}>Mã VietQR</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />
      )}

      {/* Modal xem lại mã VietQR */}
      <Modal visible={qrModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.qrModalContent}>
            <TouchableOpacity
              style={styles.closeModalBtn}
              onPress={() => setQrModalVisible(false)}
            >
              <Text style={{ fontSize: 20, color: '#888' }}>✕</Text>
            </TouchableOpacity>

            <Text style={styles.qrModalTitle}>MÃ VIETQR ĐƠN HÀNG #{activeQrOrder?.id}</Text>
            {activeQrOrder && (
              <>
                <Image
                  source={{
                    uri: `https://img.vietqr.io/image/MB-0987654321-compact2.png?amount=${activeQrOrder.total_amount}&addInfo=TRASUA%20${activeQrOrder.id}&accountName=QUAN%20TRA%20SUA%20DNTU`,
                  }}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
                <Text style={styles.qrAmountText}>
                  Số tiền: {Number(activeQrOrder.total_amount).toLocaleString('vi-VN')} đ
                </Text>
                <Text style={styles.qrNoteText}>Nội dung: TRASUA {activeQrOrder.id}</Text>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f5f8', padding: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  searchBox: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e1e2e6',
    borderRadius: 20,
    paddingHorizontal: 14,
    height: 42,
    fontSize: 13,
  },
  searchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d35400',
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 20,
    marginLeft: 8,
  },
  searchBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  // Member Card
  memberCard: {
    backgroundColor: '#2c3e50',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 3,
  },
  memberCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  memberGreeting: { color: '#bdc3c7', fontSize: 11, fontWeight: '600' },
  memberName: { color: '#fff', fontSize: 16, fontWeight: '800', marginTop: 2 },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  pointsText: { color: '#f1c40f', fontSize: 13, fontWeight: '800', marginLeft: 4 },
  memberPerk: { color: '#ecf0f1', fontSize: 11, marginTop: 8, fontStyle: 'italic' },

  listHeaderTitle: { fontSize: 14, fontWeight: '700', color: '#555', marginBottom: 8 },

  emptyContainer: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#444', marginBottom: 4 },
  emptySub: { fontSize: 12, color: '#888', textAlign: 'center' },

  // Order Card
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingBottom: 8,
  },
  orderId: { fontSize: 15, fontWeight: '800', color: '#2c3e50' },
  orderDate: { fontSize: 11, color: '#95a5a6', marginTop: 2 },
  paymentBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  vietqrBadge: { backgroundColor: '#eaf2f8' },
  codBadge: { backgroundColor: '#eafaf1' },
  paymentBadgeText: { fontSize: 10, fontWeight: '800' },

  // Timeline
  timelineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  timelineStep: { alignItems: 'center', width: 62 },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#eee',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  stepCircleActive: { backgroundColor: '#27ae60' },
  stepCircleCurrent: { backgroundColor: '#e67e22', transform: [{ scale: 1.1 }] },
  stepLabel: { fontSize: 10, color: '#999', textAlign: 'center' },
  stepLabelActive: { color: '#2c3e50', fontWeight: '700' },
  stepLine: { flex: 1, height: 2, backgroundColor: '#eee', marginTop: -14 },
  stepLineActive: { backgroundColor: '#27ae60' },
  cancelledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdeeed',
    padding: 8,
    borderRadius: 8,
    marginVertical: 10,
  },
  cancelledText: { fontSize: 12, color: '#e74c3c', fontWeight: '700', marginLeft: 6 },

  // Customer Info
  customerBox: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 8,
    marginVertical: 6,
  },
  customerText: { fontSize: 12, color: '#555', marginVertical: 1 },
  noteText: { fontSize: 11, color: '#e67e22', fontStyle: 'italic', marginTop: 2 },

  // Items
  itemList: { marginVertical: 6 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  itemName: { fontSize: 12, fontWeight: '700', color: '#333' },
  itemOptionsText: { fontSize: 11, color: '#777' },
  itemPrice: { fontSize: 12, fontWeight: '700', color: '#d35400' },

  // Footer
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 8,
    marginTop: 6,
  },
  discountText: { fontSize: 11, color: '#27ae60' },
  orderTotal: { fontSize: 15, fontWeight: '800', color: '#d35400' },
  reopenQrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2980b9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  reopenQrText: { color: '#fff', fontSize: 11, fontWeight: '700', marginLeft: 4 },

  // QR Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  qrModalContent: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  closeModalBtn: { alignSelf: 'flex-end', padding: 4 },
  qrModalTitle: { fontSize: 14, fontWeight: '800', color: '#2c3e50', marginBottom: 10 },
  qrImage: { width: 200, height: 200, borderRadius: 10 },
  qrAmountText: { fontSize: 15, fontWeight: '800', color: '#d35400', marginTop: 10 },
  qrNoteText: { fontSize: 12, color: '#555', marginTop: 2 },
});