import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';

// Cấu hình URL API
const BASE_URL = Platform.select({
  android: 'http://10.0.2.2:8080/trasua_api',
  default: 'http://localhost:8080/trasua_api',
});

// Danh sách mã giảm giá mẫu
const VOUCHERS = {
  DNTU: { discount: 20000, desc: 'Giảm 20.000đ từ ĐH DNTU' },
  FREESHIP: { discount: 15000, desc: 'Miễn phí giao hàng (15.000đ)' },
  CHAOBANMOI: { discount: 10000, desc: 'Ưu đãi bạn mới (10.000đ)' },
};

export default function CartScreen({ navigation }) {
  const { cart, removeFromCart, clearCart, getTotalAmount, wonVoucher, setWonVoucher } = useCart();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');

  // Tùy chọn giao hàng & Thanh toán
  const [deliveryType, setDeliveryType] = useState('now'); // 'now' | 'scheduled'
  const [scheduledTime, setScheduledTime] = useState('11:30 (Giờ giải lao)');
  const [paymentMethod, setPaymentMethod] = useState('COD'); // 'COD' | 'VIETQR'

  // Điểm tích lũy thành viên
  const [memberInfo, setMemberInfo] = useState(null);
  const [checkingMember, setCheckingMember] = useState(false);

  // Voucher
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal VietQR
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [createdOrderInfo, setCreatedOrderInfo] = useState(null);

  // Tự động nhận voucher từ mini-game
  useEffect(() => {
    if (wonVoucher && !appliedVoucher) {
      setVoucherCode(wonVoucher.code);
      setAppliedVoucher(wonVoucher);
    }
  }, [wonVoucher]);

  const rawTotal = getTotalAmount();
  const shippingFee = rawTotal > 0 ? (appliedVoucher?.code === 'FREESHIP' ? 0 : 15000) : 0;
  const discountAmount = appliedVoucher ? Math.min(appliedVoucher.discount, rawTotal) : 0;
  const finalTotal = Math.max(0, rawTotal + shippingFee - discountAmount);
  const estimatedPoints = Math.floor(finalTotal / 10000);

  // Kiểm tra điểm tích lũy thành viên
  const handleCheckMember = async () => {
    if (!phone.trim()) {
      Alert.alert('Nhập SĐT', 'Vui lòng nhập số điện thoại để kiểm tra điểm.');
      return;
    }
    setCheckingMember(true);
    try {
      const res = await fetch(`${BASE_URL}/get_member.php?phone=${phone.trim()}`);
      const json = await res.json();
      if (json.status === 'success') {
        setMemberInfo(json.data);
        if (json.data.name && json.data.name !== 'Khách hàng mới' && !name) {
          setName(json.data.name);
        }
        Alert.alert(
          'Thành viên thân thiết',
          `Xin chào ${json.data.name}!\nBạn đang có: ${json.data.points} điểm tích lũy.`
        );
      }
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể kiểm tra thông tin thành viên.');
    } finally {
      setCheckingMember(false);
    }
  };

  const handleApplyVoucher = () => {
    const code = voucherCode.trim().toUpperCase();
    if (!code) return;

    if (VOUCHERS[code]) {
      setAppliedVoucher({ code, ...VOUCHERS[code] });
      Alert.alert('Thành công', `Đã áp dụng mã ${code}: ${VOUCHERS[code].desc}`);
    } else {
      Alert.alert('Mã không hợp lệ', 'Mã giảm giá không tồn tại hoặc đã hết hạn.');
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      Alert.alert('Giỏ hàng trống', 'Vui lòng chọn món trước khi đặt hàng.');
      return;
    }
    if (!name.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ Họ tên, SĐT và Địa chỉ giao hàng.');
      return;
    }

    setSubmitting(true);
    const fullNote = deliveryType === 'scheduled'
      ? `[HẸN GIỜ: ${scheduledTime}] ${orderNote}`
      : orderNote;

    const payload = {
      customer_name: name.trim(),
      customer_phone: phone.trim(),
      delivery_address: address.trim(),
      note: fullNote,
      discount: discountAmount,
      total_amount: finalTotal,
      payment_method: paymentMethod,
      cart: cart,
    };

    try {
      const response = await fetch(`${BASE_URL}/create_order.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const res = await response.json();
      if (res.status === 'success') {
        const orderData = {
          order_id: res.order_id,
          total: finalTotal,
          points: res.points_earned,
          phone: phone.trim(),
        };

        if (paymentMethod === 'VIETQR') {
          setCreatedOrderInfo(orderData);
          setQrModalVisible(true);
        } else {
          Alert.alert(
            '🎉 Đặt hàng thành công!',
            `Mã đơn: #${res.order_id}\nTổng thanh toán: ${finalTotal.toLocaleString('vi-VN')} đ\nBạn được tích +${res.points_earned} điểm!`,
            [
              {
                text: 'Theo dõi đơn hàng',
                onPress: () => {
                  clearCart();
                  setWonVoucher(null);
                  navigation.navigate('Lịch sử', { phone: phone.trim() });
                },
              },
              {
                text: 'OK',
                onPress: () => {
                  clearCart();
                  setWonVoucher(null);
                },
              },
            ]
          );
        }
      } else {
        Alert.alert('Lỗi', res.message || 'Không thể tạo đơn hàng.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Lỗi mạng', 'Không thể kết nối đến Backend XAMPP.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 1. Danh sách món trong giỏ */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Giỏ Hàng Của Bạn</Text>
          <Text style={styles.itemCountBadge}>{cart.length} món</Text>
        </View>

        {cart.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 40, marginBottom: 8 }}>🛒</Text>
            <Text style={styles.emptyText}>Chưa có món nào trong giỏ hàng</Text>
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => navigation.navigate('Thực đơn')}
            >
              <Text style={styles.exploreBtnText}>Khám phá thực đơn ngay</Text>
            </TouchableOpacity>
          </View>
        ) : (
          cart.map((item, index) => (
            <View key={index} style={styles.cartItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>
                  {item.name} <Text style={{ color: '#d35400' }}>(Size {item.size})</Text> x{item.quantity}
                </Text>
                <Text style={styles.itemOptions}>
                  Đường: {item.sugar} | Đá: {item.ice}
                </Text>
                {item.toppings?.length > 0 && (
                  <Text style={styles.itemToppingText}>+ Topping: {item.toppings.join(', ')}</Text>
                )}
                {item.item_note ? (
                  <Text style={styles.itemNoteText}>Ghi chú: {item.item_note}</Text>
                ) : null}
                <Text style={styles.itemSubtotal}>
                  {Number(item.subtotal).toLocaleString('vi-VN')} đ
                </Text>
              </View>

              <TouchableOpacity onPress={() => removeFromCart(index)} style={styles.removeBtn}>
                <Ionicons name="trash-outline" size={18} color="#e74c3c" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>

      {cart.length > 0 && (
        <>
          {/* 2. Thông tin nhận hàng & Tích điểm */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Thông Tin Giao Hàng</Text>
              {memberInfo && (
                <View style={styles.memberBadge}>
                  <Ionicons name="ribbon" size={12} color="#856404" />
                  <Text style={styles.memberBadgeText}>{memberInfo.points} điểm</Text>
                </View>
              )}
            </View>

            <TextInput
              placeholder="Họ và tên người nhận *"
              value={name}
              onChangeText={setName}
              style={styles.input}
            />

            <View style={styles.phoneRow}>
              <TextInput
                placeholder="Số điện thoại *"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
              />
              <TouchableOpacity
                style={styles.checkMemberBtn}
                onPress={handleCheckMember}
                disabled={checkingMember}
              >
                {checkingMember ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.checkMemberText}>Kiểm tra điểm</Text>
                )}
              </TouchableOpacity>
            </View>

            <TextInput
              placeholder="Địa chỉ giao hàng (Tòa nhà, số phòng, KTX...) *"
              value={address}
              onChangeText={setAddress}
              style={[styles.input, { marginTop: 8 }]}
            />

            <TextInput
              placeholder="Ghi chú giao hàng (vd: Đứng ở cổng trường gọi trước)"
              value={orderNote}
              onChangeText={setOrderNote}
              style={styles.input}
            />

            {/* Thời gian giao */}
            <Text style={styles.subHeader}>Thời gian giao hàng:</Text>
            <View style={styles.optionRow}>
              <TouchableOpacity
                style={[styles.selectChip, deliveryType === 'now' && styles.selectChipActive]}
                onPress={() => setDeliveryType('now')}
              >
                <Ionicons name="flash" size={14} color={deliveryType === 'now' ? '#fff' : '#e67e22'} />
                <Text style={[styles.selectChipText, deliveryType === 'now' && styles.selectChipTextActive]}>
                  Giao ngay (15-20p)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.selectChip, deliveryType === 'scheduled' && styles.selectChipActive]}
                onPress={() => setDeliveryType('scheduled')}
              >
                <Ionicons name="time" size={14} color={deliveryType === 'scheduled' ? '#fff' : '#e67e22'} />
                <Text style={[styles.selectChipText, deliveryType === 'scheduled' && styles.selectChipTextActive]}>
                  Hẹn giờ nhận
                </Text>
              </TouchableOpacity>
            </View>

            {deliveryType === 'scheduled' && (
              <TextInput
                placeholder="Nhập giờ hẹn (ví dụ: 11h45 tan học)"
                value={scheduledTime}
                onChangeText={setScheduledTime}
                style={[styles.input, { backgroundColor: '#fff9e6', borderColor: '#f39c12' }]}
              />
            )}
          </View>

          {/* 3. Phương thức thanh toán */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Phương Thức Thanh Toán</Text>

            <TouchableOpacity
              style={[styles.paymentMethodItem, paymentMethod === 'COD' && styles.paymentMethodActive]}
              onPress={() => setPaymentMethod('COD')}
            >
              <View style={styles.paymentIconBox}>
                <Ionicons name="cash-outline" size={22} color="#27ae60" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.paymentName}>Tiền mặt khi nhận hàng (COD)</Text>
                <Text style={styles.paymentDesc}>Thanh toán cho shipper khi nhận trà sữa</Text>
              </View>
              <Ionicons
                name={paymentMethod === 'COD' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={paymentMethod === 'COD' ? '#d35400' : '#ccc'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.paymentMethodItem, paymentMethod === 'VIETQR' && styles.paymentMethodActive]}
              onPress={() => setPaymentMethod('VIETQR')}
            >
              <View style={[styles.paymentIconBox, { backgroundColor: '#e8f4fd' }]}>
                <Ionicons name="qr-code-outline" size={22} color="#2980b9" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.paymentName}>Quét mã VietQR tự động</Text>
                  <View style={styles.hotTag}><Text style={styles.hotTagText}>KHUYÊN DÙNG</Text></View>
                </View>
                <Text style={styles.paymentDesc}>Mở app ngân hàng quét mã chuyển khoản tức thì</Text>
              </View>
              <Ionicons
                name={paymentMethod === 'VIETQR' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={paymentMethod === 'VIETQR' ? '#d35400' : '#ccc'}
              />
            </TouchableOpacity>
          </View>

          {/* 4. Khuyến mãi & Voucher */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Mã Khuyến Mãi & Giảm Giá</Text>
            <View style={styles.voucherInputRow}>
              <TextInput
                placeholder="Nhập mã voucher (DNTU, FREESHIP...)"
                value={voucherCode}
                onChangeText={setVoucherCode}
                autoCapitalize="characters"
                style={styles.voucherInput}
              />
              <TouchableOpacity style={styles.voucherBtn} onPress={handleApplyVoucher}>
                <Text style={styles.voucherBtnText}>Áp dụng</Text>
              </TouchableOpacity>
            </View>

            {appliedVoucher && (
              <View style={styles.appliedBox}>
                <Ionicons name="checkmark-circle" size={16} color="#27ae60" />
                <Text style={styles.appliedText}>
                  Đã áp dụng mã <Text style={{ fontWeight: '800' }}>{appliedVoucher.code}</Text>: -{appliedVoucher.discount.toLocaleString('vi-VN')} đ
                </Text>
              </View>
            )}

            <View style={styles.quickVoucherRow}>
              {Object.keys(VOUCHERS).map((code) => (
                <TouchableOpacity
                  key={code}
                  style={styles.quickVoucherBadge}
                  onPress={() => {
                    setVoucherCode(code);
                    setAppliedVoucher({ code, ...VOUCHERS[code] });
                  }}
                >
                  <Text style={styles.quickVoucherCode}>{code}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 5. Tóm tắt chi phí & Đặt hàng */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Tóm Tắt Đơn Hàng</Text>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tạm tính tiền món:</Text>
              <Text style={styles.summaryVal}>{rawTotal.toLocaleString('vi-VN')} đ</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Phí giao hàng:</Text>
              <Text style={styles.summaryVal}>
                {shippingFee === 0 ? 'Miễn phí' : `${shippingFee.toLocaleString('vi-VN')} đ`}
              </Text>
            </View>

            {discountAmount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: '#27ae60' }]}>Giảm giá voucher:</Text>
                <Text style={[styles.summaryVal, { color: '#27ae60' }]}>
                  -{discountAmount.toLocaleString('vi-VN')} đ
                </Text>
              </View>
            )}

            <View style={[styles.summaryRow, styles.totalRow]}>
              <View>
                <Text style={styles.totalLabel}>Tổng Thanh Toán:</Text>
                <Text style={styles.pointsEarnedText}>🎁 Tích lũy dự kiến: +{estimatedPoints} điểm</Text>
              </View>
              <Text style={styles.totalVal}>{finalTotal.toLocaleString('vi-VN')} đ</Text>
            </View>

            <TouchableOpacity
              style={[styles.checkoutBtn, submitting && { opacity: 0.7 }]}
              onPress={handleCheckout}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.checkoutBtnText}>
                  {paymentMethod === 'VIETQR' ? '⚡ Thanh toán VietQR & Đặt hàng' : '🛵 Xác nhận đặt hàng (COD)'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* 6. Modal Thanh toán VietQR Tự Động */}
      <Modal visible={qrModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.qrModalContent}>
            <Text style={styles.qrModalTitle}>📱 QUÉT MÃ VIETQR ĐỂ THANH TOÁN</Text>
            <Text style={styles.qrModalSub}>
              Mở bất kỳ ứng dụng Ngân hàng (VCB, MB, BIDV, Techcombank, MoMo...) để quét mã:
            </Text>

            {createdOrderInfo && (
              <>
                <View style={styles.qrImageBox}>
                  <Image
                    source={{
                      uri: `https://img.vietqr.io/image/MB-0987654321-compact2.png?amount=${createdOrderInfo.total}&addInfo=TRASUA%20${createdOrderInfo.order_id}&accountName=QUAN%20TRA%20SUA%20DNTU`,
                    }}
                    style={styles.qrImage}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.bankDetailCard}>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankLabel}>Ngân hàng:</Text>
                    <Text style={styles.bankValue}>MBBank (Quân Đội)</Text>
                  </View>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankLabel}>Số tài khoản:</Text>
                    <Text style={[styles.bankValue, { color: '#2980b9' }]}>0987654321</Text>
                  </View>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankLabel}>Chủ tài khoản:</Text>
                    <Text style={styles.bankValue}>QUÁN TRÀ SỮA DNTU</Text>
                  </View>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankLabel}>Số tiền:</Text>
                    <Text style={[styles.bankValue, { color: '#e74c3c', fontSize: 15 }]}>
                      {createdOrderInfo.total.toLocaleString('vi-VN')} đ
                    </Text>
                  </View>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankLabel}>Nội dung:</Text>
                    <Text style={[styles.bankValue, { fontWeight: '800' }]}>
                      TRASUA {createdOrderInfo.order_id}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.confirmTransferBtn}
                  onPress={() => {
                    setQrModalVisible(false);
                    clearCart();
                    setWonVoucher(null);
                    Alert.alert(
                      'Hoàn tất',
                      'Đơn hàng của bạn đã được ghi nhận. Quán đang tiến hành pha chế ngay!'
                    );
                    navigation.navigate('Lịch sử', { phone: createdOrderInfo.phone });
                  }}
                >
                  <Text style={styles.confirmTransferText}>✅ Tôi Đã Chuyển Khoản Xong</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  sectionCard: {
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginTop: 10,
    marginBottom: 4,
    borderRadius: 14,
    padding: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#2c3e50' },
  itemCountBadge: {
    backgroundColor: '#f1f2f6',
    color: '#666',
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    fontWeight: '700',
  },
  subHeader: { fontSize: 12, fontWeight: '700', color: '#555', marginTop: 10, marginBottom: 6 },

  emptyBox: { alignItems: 'center', paddingVertical: 30 },
  emptyText: { color: '#888', fontSize: 13, marginBottom: 12 },
  exploreBtn: {
    backgroundColor: '#d35400',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
  },
  exploreBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },

  // Cart Items
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  itemName: { fontSize: 13, fontWeight: '700', color: '#333' },
  itemOptions: { fontSize: 11, color: '#777', marginTop: 2 },
  itemToppingText: { fontSize: 11, color: '#27ae60', marginTop: 1 },
  itemNoteText: { fontSize: 11, color: '#888', fontStyle: 'italic', marginTop: 1 },
  itemSubtotal: { fontSize: 13, fontWeight: '800', color: '#d35400', marginTop: 4 },
  removeBtn: { padding: 8 },

  // Inputs
  input: {
    borderWidth: 1,
    borderColor: '#e1e2e6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: '#fafbfc',
    marginBottom: 8,
  },
  phoneRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  checkMemberBtn: {
    backgroundColor: '#f39c12',
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  checkMemberText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3cd',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  memberBadgeText: { color: '#856404', fontSize: 11, fontWeight: '700', marginLeft: 4 },

  optionRow: { flexDirection: 'row', marginBottom: 8 },
  selectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: '#fff',
  },
  selectChipActive: { backgroundColor: '#e67e22', borderColor: '#e67e22' },
  selectChipText: { fontSize: 11, color: '#555', marginLeft: 4, fontWeight: '600' },
  selectChipTextActive: { color: '#fff', fontWeight: '700' },

  // Payment
  paymentMethodItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    backgroundColor: '#fafafa',
  },
  paymentMethodActive: { borderColor: '#d35400', backgroundColor: '#fffaf5' },
  paymentIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#eafaf1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentName: { fontSize: 13, fontWeight: '700', color: '#2c3e50' },
  paymentDesc: { fontSize: 11, color: '#888', marginTop: 1 },
  hotTag: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
  },
  hotTagText: { color: '#fff', fontSize: 9, fontWeight: '800' },

  // Voucher
  voucherInputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  voucherInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e1e2e6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: '#fafbfc',
  },
  voucherBtn: {
    backgroundColor: '#27ae60',
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  voucherBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  appliedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eafaf1',
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
  },
  appliedText: { fontSize: 11, color: '#27ae60', marginLeft: 6 },
  quickVoucherRow: { flexDirection: 'row', marginTop: 4 },
  quickVoucherBadge: {
    backgroundColor: '#f1f2f6',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#bbb',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 6,
  },
  quickVoucherCode: { fontSize: 10, fontWeight: '700', color: '#555' },

  // Summary
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  summaryLabel: { fontSize: 12, color: '#666' },
  summaryVal: { fontSize: 12, fontWeight: '600', color: '#333' },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
    marginTop: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  totalLabel: { fontSize: 14, fontWeight: '800', color: '#2c3e50' },
  pointsEarnedText: { fontSize: 11, color: '#f39c12', fontWeight: '700', marginTop: 2 },
  totalVal: { fontSize: 18, fontWeight: '800', color: '#d35400' },
  checkoutBtn: {
    backgroundColor: '#d35400',
    borderRadius: 24,
    paddingVertical: 12,
    alignItems: 'center',
    elevation: 3,
  },
  checkoutBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },

  // Modal QR
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  qrModalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
  },
  qrModalTitle: { fontSize: 15, fontWeight: '800', color: '#2c3e50', textAlign: 'center' },
  qrModalSub: { fontSize: 11, color: '#777', textAlign: 'center', marginVertical: 6 },
  qrImageBox: {
    width: 210,
    height: 210,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e1e2e6',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 10,
    overflow: 'hidden',
  },
  qrImage: { width: 200, height: 200 },
  bankDetailCard: {
    width: '100%',
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  bankDetailRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  bankLabel: { fontSize: 11, color: '#777' },
  bankValue: { fontSize: 12, fontWeight: '700', color: '#333' },
  confirmTransferBtn: {
    width: '100%',
    backgroundColor: '#27ae60',
    paddingVertical: 11,
    borderRadius: 20,
    alignItems: 'center',
  },
  confirmTransferText: { color: '#fff', fontSize: 13, fontWeight: '800' },
});