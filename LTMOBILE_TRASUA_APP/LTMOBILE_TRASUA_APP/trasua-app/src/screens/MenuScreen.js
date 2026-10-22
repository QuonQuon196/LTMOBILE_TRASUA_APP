import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Alert,
  Platform,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';

// Cấu hình URL API
const BASE_URL = Platform.select({
  android: 'http://10.0.2.2:8080/trasua_api',
  default: 'http://localhost:8080/trasua_api',
});

// Banner quảng cáo
const BANNERS = [
  {
    id: 1,
    title: '🔥 GIẢM 20.000Đ TỪ ĐH DNTU',
    subtitle: 'Nhập mã "DNTU" cho đơn từ 50k',
    bgColor: '#e67e22',
    code: 'DNTU',
    tag: 'ƯU ĐÃI SINH VIÊN',
  },
  {
    id: 2,
    title: '🛵 MIỄN PHÍ VẬN CHUYỂN TOÀN BỘ',
    subtitle: 'Nhập mã "FREESHIP" - Giao tận bàn học',
    bgColor: '#16a085',
    code: 'FREESHIP',
    tag: 'FREESHIP',
  },
  {
    id: 3,
    title: '🧋 ĐỒNG GIÁ 29K KHUNG GIỜ VÀNG',
    subtitle: 'Áp dụng từ 14h - 17h hàng ngày',
    bgColor: '#8e44ad',
    code: 'CHAOBANMOI',
    tag: 'HOT DEAL',
  },
];

export default function MenuScreen() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [toppings, setToppings] = useState([]);
  const [loading, setLoading] = useState(true);

  // Bộ lọc & Tìm kiếm
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null); // null = Tất cả
  const [filterType, setFilterType] = useState('all'); // all | favorite | bestseller | new
  const [sortByPrice, setSortByPrice] = useState(null); // null | 'asc' | 'desc'

  // State chọn món trong Modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedSugar, setSelectedSugar] = useState('100%');
  const [selectedIce, setSelectedIce] = useState('100%');
  const [selectedToppings, setSelectedToppings] = useState([]);
  const [itemNote, setItemNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  // Mini-game "Hôm nay uống gì?"
  const [gameVisible, setGameVisible] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [randomResult, setRandomResult] = useState(null);

  const { addToCart, favorites, toggleFavorite, isFavorite, setWonVoucher } = useCart();

  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    try {
      const response = await fetch(`${BASE_URL}/get_menu.php`);
      const json = await response.json();
      if (json.status === 'success') {
        setProducts(json.data.products || []);
        setCategories(json.data.categories || []);
        setToppings(json.data.toppings || []);
      }
    } catch (error) {
      console.error('Lỗi khi fetch menu:', error);
      Alert.alert('Lỗi kết nối', 'Không thể nạp dữ liệu từ máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = (item) => {
    setSelectedProduct(item);
    setSelectedSize('M');
    setSelectedSugar('100%');
    setSelectedIce('100%');
    setSelectedToppings([]);
    setItemNote('');
    setQuantity(1);
    setModalVisible(true);
  };

  const toggleTopping = (topping) => {
    if (selectedToppings.some((t) => t.id === topping.id)) {
      setSelectedToppings(selectedToppings.filter((t) => t.id !== topping.id));
    } else {
      setSelectedToppings([...selectedToppings, topping]);
    }
  };

  // Tính tiền
  const extraSizePrice = selectedSize === 'L' ? 6000 : 0;
  const extraToppingPrice = selectedToppings.reduce((sum, t) => sum + Number(t.price), 0);
  const unitPrice = (selectedProduct ? Number(selectedProduct.base_price) : 0) + extraSizePrice + extraToppingPrice;
  const currentSubtotal = unitPrice * quantity;

  const handleConfirmAddToCart = () => {
    addToCart({
      product_id: selectedProduct.id,
      name: selectedProduct.name,
      size: selectedSize,
      sugar: selectedSugar,
      ice: selectedIce,
      toppings: selectedToppings.map((t) => t.name),
      item_note: itemNote.trim(),
      quantity: quantity,
      unit_price: unitPrice,
      subtotal: currentSubtotal,
    });
    setModalVisible(false);
    Alert.alert('Thành công', `Đã thêm ${selectedProduct.name} vào giỏ!`);
  };

  // Logic Mini-game "Hôm nay uống gì?"
  const handleSpinWheel = () => {
    if (products.length === 0) return;
    setIsSpinning(true);
    setRandomResult(null);

    let count = 0;
    const interval = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * products.length);
      setRandomResult(products[randomIndex]);
      count++;
      if (count >= 15) {
        clearInterval(interval);
        setIsSpinning(false);
        // Tặng kèm voucher ngẫu nhiên
        setWonVoucher({
          code: 'DNTU',
          discount: 20000,
          desc: 'Voucher 20.000đ từ vòng quay may mắn!',
        });
      }
    }, 100);
  };

  // Lọc & Sắp xếp danh sách món
  let filteredProducts = products.filter((item) => {
    const matchName = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = selectedCategory === null || String(item.category_id) === String(selectedCategory);
    
    // Lọc theo tag
    let matchFilter = true;
    if (filterType === 'favorite') matchFilter = isFavorite(item.id);
    else if (filterType === 'bestseller') matchFilter = Number(item.is_bestseller) === 1;
    else if (filterType === 'new') matchFilter = Number(item.is_new) === 1;

    return matchName && matchCategory && matchFilter;
  });

  if (sortByPrice === 'asc') {
    filteredProducts = [...filteredProducts].sort((a, b) => Number(a.base_price) - Number(b.base_price));
  } else if (sortByPrice === 'desc') {
    filteredProducts = [...filteredProducts].sort((a, b) => Number(b.base_price) - Number(a.base_price));
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#d35400" />
        <Text style={{ marginTop: 8, color: '#666' }}>Đang tải thực đơn thơm ngon...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 1. Thanh tìm kiếm & Nút Mini-game */}
      <View style={styles.topBar}>
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={18} color="#888" style={{ marginRight: 6 }} />
          <TextInput
            placeholder="Tìm trà sữa, cà phê, topping..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearch}>
              <Text style={{ color: '#888' }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Nút Mini-game "Hôm nay uống gì?" */}
        <TouchableOpacity style={styles.gameBtn} onPress={() => setGameVisible(true)}>
          <Ionicons name="dice" size={20} color="#fff" />
          <Text style={styles.gameBtnText}>Gợi ý 🎲</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* 2. Banner Khuyến mãi Carousel */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.bannerScroll}
            >
              {BANNERS.map((b) => (
                <View key={b.id} style={[styles.bannerCard, { backgroundColor: b.bgColor }]}>
                  <View style={styles.bannerBadge}>
                    <Text style={styles.bannerBadgeText}>{b.tag}</Text>
                  </View>
                  <Text style={styles.bannerTitle}>{b.title}</Text>
                  <Text style={styles.bannerSub}>{b.subtitle}</Text>
                  <TouchableOpacity
                    style={styles.bannerBtn}
                    onPress={() => {
                      setWonVoucher({ code: b.code, discount: 20000, desc: b.subtitle });
                      Alert.alert('Đã lưu mã!', `Mã ${b.code} đã được tự động áp dụng vào giỏ hàng.`);
                    }}
                  >
                    <Text style={styles.bannerBtnText}>Dùng mã ngay</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>

            {/* 3. Danh mục món cuộn ngang */}
            <View style={styles.categoryWrapper}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
                <TouchableOpacity
                  style={[styles.catChip, selectedCategory === null && styles.catChipActive]}
                  onPress={() => setSelectedCategory(null)}
                >
                  <Text style={[styles.catChipText, selectedCategory === null && styles.catChipTextActive]}>Tất cả</Text>
                </TouchableOpacity>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.catChip, selectedCategory === cat.id && styles.catChipActive]}
                    onPress={() => setSelectedCategory(cat.id)}
                  >
                    <Text style={[styles.catChipText, selectedCategory === cat.id && styles.catChipTextActive]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* 4. Bộ lọc nhanh: Yêu thích ❤️, Bán chạy 🔥, Mới ✨, Sắp xếp giá */}
            <View style={styles.filterBar}>
              <TouchableOpacity
                style={[styles.filterChip, filterType === 'favorite' && styles.filterChipActiveRed]}
                onPress={() => setFilterType(filterType === 'favorite' ? 'all' : 'favorite')}
              >
                <Ionicons
                  name={filterType === 'favorite' ? 'heart' : 'heart-outline'}
                  size={14}
                  color={filterType === 'favorite' ? '#fff' : '#e74c3c'}
                />
                <Text style={[styles.filterChipText, filterType === 'favorite' && { color: '#fff' }]}>
                  Yêu thích ({favorites.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.filterChip, filterType === 'bestseller' && styles.filterChipActiveOrange]}
                onPress={() => setFilterType(filterType === 'bestseller' ? 'all' : 'bestseller')}
              >
                <Ionicons
                  name="flame"
                  size={14}
                  color={filterType === 'bestseller' ? '#fff' : '#e67e22'}
                />
                <Text style={[styles.filterChipText, filterType === 'bestseller' && { color: '#fff' }]}>
                  Bán chạy
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.filterChip, filterType === 'new' && styles.filterChipActiveGreen]}
                onPress={() => setFilterType(filterType === 'new' ? 'all' : 'new')}
              >
                <Ionicons
                  name="sparkles"
                  size={14}
                  color={filterType === 'new' ? '#fff' : '#27ae60'}
                />
                <Text style={[styles.filterChipText, filterType === 'new' && { color: '#fff' }]}>
                  Món mới
                </Text>
              </TouchableOpacity>

              {/* Sắp xếp giá */}
              <TouchableOpacity
                style={[styles.filterChip, sortByPrice !== null && styles.filterChipActiveBlue]}
                onPress={() => {
                  if (sortByPrice === null) setSortByPrice('asc');
                  else if (sortByPrice === 'asc') setSortByPrice('desc');
                  else setSortByPrice(null);
                }}
              >
                <Ionicons
                  name={sortByPrice === 'desc' ? 'arrow-down' : 'arrow-up'}
                  size={14}
                  color={sortByPrice ? '#fff' : '#3498db'}
                />
                <Text style={[styles.filterChipText, sortByPrice && { color: '#fff' }]}>
                  {sortByPrice === 'asc' ? 'Giá thấp' : sortByPrice === 'desc' ? 'Giá cao' : 'Giá'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                {filterType === 'favorite' ? 'Món Bạn Đã Yêu Thích ❤️' : 'Danh Sách Món Ngon'}
              </Text>
              <Text style={styles.sectionCount}>{filteredProducts.length} món</Text>
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🧋</Text>
            <Text style={styles.emptyText}>Không tìm thấy món nào phù hợp!</Text>
            <TouchableOpacity
              style={styles.resetFilterBtn}
              onPress={() => {
                setSearchQuery('');
                setSelectedCategory(null);
                setFilterType('all');
                setSortByPrice(null);
              }}
            >
              <Text style={styles.resetFilterText}>Xem tất cả món</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => {
          const favorited = isFavorite(item.id);

          return (
            <TouchableOpacity style={styles.card} onPress={() => handleOpenDetail(item)} activeOpacity={0.8}>
              <View style={styles.cardImageWrapper}>
                <Image source={{ uri: item.image_url }} style={styles.cardImage} />

                {/* Huy hiệu Best Seller hoặc Mới */}
                {Number(item.is_bestseller) === 1 && (
                  <View style={styles.badgeBestseller}>
                    <Text style={styles.badgeText}>🔥 HOT</Text>
                  </View>
                )}
                {Number(item.is_new) === 1 && (
                  <View style={styles.badgeNew}>
                    <Text style={styles.badgeText}>✨ MỚI</Text>
                  </View>
                )}

                {/* Nút Thả Tim */}
                <TouchableOpacity
                  style={styles.favBtn}
                  onPress={() => toggleFavorite(item.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name={favorited ? 'heart' : 'heart-outline'}
                    size={20}
                    color={favorited ? '#e74c3c' : '#ffffff'}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardDesc} numberOfLines={2}>
                  {item.description}
                </Text>

                {/* Đánh giá sao */}
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={13} color="#f39c12" />
                  <Text style={styles.ratingText}>{item.rating || '4.9'}</Text>
                  <Text style={styles.ratingCount}>({item.rating_count || '50'}+ đã bán)</Text>
                </View>

                <View style={styles.priceRow}>
                  <Text style={styles.cardPrice}>{Number(item.base_price).toLocaleString('vi-VN')} đ</Text>
                  <View style={styles.addBadge}>
                    <Text style={styles.addBadgeText}>+ Đặt món</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* 5. Modal Mini-game "Hôm nay uống gì?" */}
      <Modal visible={gameVisible} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.gameModalContent}>
            <TouchableOpacity style={styles.closeModalBtn} onPress={() => setGameVisible(false)}>
              <Text style={{ fontSize: 20, color: '#888' }}>✕</Text>
            </TouchableOpacity>

            <Text style={styles.gameTitle}>🎲 HÔM NAY UỐNG GÌ?</Text>
            <Text style={styles.gameSub}>Bấm nút bên dưới để chọn ngẫu nhiên món ngon và nhận voucher may mắn!</Text>

            <View style={styles.gameBox}>
              {randomResult ? (
                <>
                  <Image source={{ uri: randomResult.image_url }} style={styles.gameResultImg} />
                  <Text style={styles.gameResultName}>{randomResult.name}</Text>
                  <Text style={styles.gameResultPrice}>
                    {Number(randomResult.base_price).toLocaleString('vi-VN')} đ
                  </Text>
                  {!isSpinning && (
                    <View style={styles.wonVoucherBox}>
                      <Text style={styles.wonVoucherText}>🎁 TẶNG BẠN VOUCHER GIẢM 20K (Mã: DNTU)</Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.gamePlaceholder}>
                  <Text style={{ fontSize: 50 }}>🧋✨</Text>
                  <Text style={{ color: '#777', marginTop: 10 }}>Sẵn sàng khám phá vị mới?</Text>
                </View>
              )}
            </View>

            <View style={styles.gameActionRow}>
              <TouchableOpacity
                style={[styles.spinBtn, isSpinning && { opacity: 0.7 }]}
                onPress={handleSpinWheel}
                disabled={isSpinning}
              >
                <Text style={styles.spinBtnText}>{isSpinning ? 'Đang quay...' : 'Quay ngẫu nhiên 🎲'}</Text>
              </TouchableOpacity>

              {randomResult && !isSpinning && (
                <TouchableOpacity
                  style={styles.chooseRandomBtn}
                  onPress={() => {
                    setGameVisible(false);
                    handleOpenDetail(randomResult);
                  }}
                >
                  <Text style={styles.chooseRandomBtnText}>Chọn món này luôn 👉</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* 6. Modal Tùy chọn Món (Size, Đường, Đá, Topping) */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedProduct && (
                <>
                  <View style={styles.modalHeaderRow}>
                    <Text style={styles.modalTitle}>{selectedProduct.name}</Text>
                    <TouchableOpacity onPress={() => setModalVisible(false)}>
                      <Ionicons name="close-circle" size={26} color="#bbb" />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.modalSub}>
                    Giá gốc: {Number(selectedProduct.base_price).toLocaleString('vi-VN')} đ
                  </Text>

                  {/* Chọn Size */}
                  <Text style={styles.sectionHeader}>Chọn Size:</Text>
                  <View style={styles.optionRow}>
                    <TouchableOpacity
                      style={[styles.optionBtn, selectedSize === 'M' && styles.optionBtnActive]}
                      onPress={() => setSelectedSize('M')}
                    >
                      <Text style={[styles.optionText, selectedSize === 'M' && styles.optionTextActive]}>
                        Size M (+0đ)
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.optionBtn, selectedSize === 'L' && styles.optionBtnActive]}
                      onPress={() => setSelectedSize('L')}
                    >
                      <Text style={[styles.optionText, selectedSize === 'L' && styles.optionTextActive]}>
                        Size L (+6.000đ)
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Chọn Mức Đường */}
                  <Text style={styles.sectionHeader}>Chọn Mức Đường:</Text>
                  <View style={styles.optionRow}>
                    {['0%', '30%', '50%', '70%', '100%'].map((sugar) => (
                      <TouchableOpacity
                        key={sugar}
                        style={[styles.optionBtnMini, selectedSugar === sugar && styles.optionBtnActive]}
                        onPress={() => setSelectedSugar(sugar)}
                      >
                        <Text style={[styles.optionText, selectedSugar === sugar && styles.optionTextActive]}>
                          {sugar}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Chọn Mức Đá */}
                  <Text style={styles.sectionHeader}>Chọn Mức Đá:</Text>
                  <View style={styles.optionRow}>
                    {['Không đá', '50% đá', '100% đá'].map((ice) => (
                      <TouchableOpacity
                        key={ice}
                        style={[styles.optionBtn, selectedIce === ice && styles.optionBtnActive]}
                        onPress={() => setSelectedIce(ice)}
                      >
                        <Text style={[styles.optionText, selectedIce === ice && styles.optionTextActive]}>
                          {ice}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Chọn Topping */}
                  <Text style={styles.sectionHeader}>Thêm Topping ({toppings.length} loại):</Text>
                  {toppings.map((t) => {
                    const isSelected = selectedToppings.some((item) => item.id === t.id);
                    return (
                      <TouchableOpacity
                        key={t.id}
                        style={[styles.toppingItem, isSelected && styles.toppingItemActive]}
                        onPress={() => toggleTopping(t)}
                      >
                        <Ionicons
                          name={isSelected ? 'checkbox' : 'square-outline'}
                          size={20}
                          color={isSelected ? '#d35400' : '#888'}
                        />
                        <Text style={[styles.toppingName, isSelected && { fontWeight: '700', color: '#d35400' }]}>
                          {t.name}
                        </Text>
                        <Text style={styles.toppingPrice}>+{Number(t.price).toLocaleString('vi-VN')} đ</Text>
                      </TouchableOpacity>
                    );
                  })}

                  {/* Ghi chú thêm */}
                  <Text style={styles.sectionHeader}>Ghi chú cho quán:</Text>
                  <TextInput
                    placeholder="Ví dụ: Mang kèm ống hút to, ly nhiều sữa..."
                    value={itemNote}
                    onChangeText={setItemNote}
                    style={styles.noteInput}
                  />

                  {/* Chọn số lượng */}
                  <View style={styles.quantityRow}>
                    <Text style={styles.sectionHeader}>Số lượng ly:</Text>
                    <View style={styles.counterBox}>
                      <TouchableOpacity
                        style={styles.counterBtn}
                        onPress={() => setQuantity(Math.max(1, quantity - 1))}
                      >
                        <Text style={styles.counterBtnText}>-</Text>
                      </TouchableOpacity>
                      <Text style={styles.quantityNum}>{quantity}</Text>
                      <TouchableOpacity
                        style={styles.counterBtn}
                        onPress={() => setQuantity(quantity + 1)}
                      >
                        <Text style={styles.counterBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Nút bấm thêm vào giỏ */}
                  <View style={styles.modalActionRow}>
                    <View>
                      <Text style={styles.subtotalLabel}>Tổng tạm tính:</Text>
                      <Text style={styles.subtotalValue}>{currentSubtotal.toLocaleString('vi-VN')} đ</Text>
                    </View>
                    <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmAddToCart}>
                      <Text style={styles.confirmBtnText}>+ Thêm vào giỏ</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f2f6',
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13, color: '#333' },
  clearSearch: { padding: 4 },
  gameBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e67e22',
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 20,
    marginLeft: 8,
    elevation: 2,
  },
  gameBtnText: { color: '#fff', fontWeight: '700', fontSize: 12, marginLeft: 4 },

  // Banners
  bannerScroll: { paddingHorizontal: 10, paddingVertical: 10 },
  bannerCard: {
    width: 270,
    borderRadius: 14,
    padding: 14,
    marginRight: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  bannerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  bannerBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  bannerTitle: { color: '#fff', fontSize: 14, fontWeight: '800', marginBottom: 2 },
  bannerSub: { color: '#fff', fontSize: 11, opacity: 0.9, marginBottom: 8 },
  bannerBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  bannerBtnText: { color: '#333', fontSize: 11, fontWeight: '700' },

  // Categories
  categoryWrapper: { backgroundColor: '#fff', paddingVertical: 6 },
  categoryScroll: { paddingHorizontal: 10 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#f1f2f6',
    marginRight: 8,
  },
  catChipActive: { backgroundColor: '#d35400' },
  catChipText: { fontSize: 12, color: '#555', fontWeight: '600' },
  catChipTextActive: { color: '#fff', fontWeight: '700' },

  // Filter Bar
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f5f5f5',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#eee',
    marginRight: 6,
    backgroundColor: '#fafafa',
  },
  filterChipText: { fontSize: 11, fontWeight: '600', marginLeft: 4, color: '#555' },
  filterChipActiveRed: { backgroundColor: '#e74c3c', borderColor: '#e74c3c' },
  filterChipActiveOrange: { backgroundColor: '#e67e22', borderColor: '#e67e22' },
  filterChipActiveGreen: { backgroundColor: '#27ae60', borderColor: '#27ae60' },
  filterChipActiveBlue: { backgroundColor: '#2980b9', borderColor: '#2980b9' },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#2c3e50' },
  sectionCount: { fontSize: 12, color: '#888' },

  // Product Card
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 12,
    marginVertical: 6,
    borderRadius: 12,
    padding: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  cardImageWrapper: { position: 'relative' },
  cardImage: { width: 95, height: 95, borderRadius: 10 },
  badgeBestseller: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: '#e74c3c',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeNew: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: '#27ae60',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  favBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 14,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: { flex: 1, marginLeft: 12, justifyContent: 'space-between' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#2c3e50' },
  cardDesc: { fontSize: 11, color: '#7f8c8d', marginVertical: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 2 },
  ratingText: { fontSize: 11, fontWeight: '700', color: '#333', marginLeft: 3 },
  ratingCount: { fontSize: 10, color: '#999', marginLeft: 4 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardPrice: { fontSize: 14, fontWeight: '800', color: '#d35400' },
  addBadge: {
    backgroundColor: '#d35400',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  addBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  // Empty State
  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { fontSize: 44, marginBottom: 8 },
  emptyText: { color: '#888', fontSize: 13, marginBottom: 12 },
  resetFilterBtn: {
    backgroundColor: '#d35400',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  resetFilterText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  // Modal Game
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  gameModalContent: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
  },
  closeModalBtn: { alignSelf: 'flex-end', padding: 4 },
  gameTitle: { fontSize: 18, fontWeight: '800', color: '#e67e22', marginBottom: 4 },
  gameSub: { fontSize: 12, color: '#666', textAlign: 'center', marginBottom: 14 },
  gameBox: {
    width: '100%',
    minHeight: 180,
    backgroundColor: '#fbfbfb',
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#e67e22',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  gamePlaceholder: { alignItems: 'center' },
  gameResultImg: { width: 100, height: 100, borderRadius: 50, marginBottom: 8 },
  gameResultName: { fontSize: 15, fontWeight: '700', color: '#2c3e50', textAlign: 'center' },
  gameResultPrice: { fontSize: 14, fontWeight: '800', color: '#d35400', marginTop: 2 },
  wonVoucherBox: {
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#ffeeba',
  },
  wonVoucherText: { color: '#856404', fontSize: 11, fontWeight: '700' },
  gameActionRow: { width: '100%', marginTop: 16 },
  spinBtn: {
    backgroundColor: '#e67e22',
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  spinBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  chooseRandomBtn: {
    backgroundColor: '#27ae60',
    borderRadius: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  chooseRandomBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  // Modal Customization
  modalContent: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
  },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#2c3e50', flex: 1 },
  modalSub: { fontSize: 13, color: '#e67e22', fontWeight: '700', marginBottom: 12 },
  sectionHeader: { fontSize: 13, fontWeight: '700', color: '#333', marginTop: 12, marginBottom: 6 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },
  optionBtn: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 6,
    backgroundColor: '#fdfdfd',
  },
  optionBtnMini: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
    marginBottom: 6,
    backgroundColor: '#fdfdfd',
  },
  optionBtnActive: { borderColor: '#d35400', backgroundColor: '#d35400' },
  optionText: { fontSize: 12, color: '#555', fontWeight: '600' },
  optionTextActive: { color: '#fff', fontWeight: '700' },
  toppingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f1f1',
  },
  toppingItemActive: { backgroundColor: '#fef9e7' },
  toppingName: { flex: 1, fontSize: 12, color: '#444', marginLeft: 8 },
  toppingPrice: { fontSize: 12, color: '#d35400', fontWeight: '600' },
  noteInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    backgroundColor: '#fafafa',
  },
  quantityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 12,
  },
  counterBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f1f2f6', borderRadius: 16 },
  counterBtn: { width: 34, height: 34, justifyContent: 'center', alignItems: 'center' },
  counterBtnText: { fontSize: 18, fontWeight: '700', color: '#333' },
  quantityNum: { fontSize: 14, fontWeight: '700', minWidth: 28, textAlign: 'center' },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  subtotalLabel: { fontSize: 11, color: '#888' },
  subtotalValue: { fontSize: 17, fontWeight: '800', color: '#d35400' },
  confirmBtn: {
    backgroundColor: '#d35400',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    elevation: 2,
  },
  confirmBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});