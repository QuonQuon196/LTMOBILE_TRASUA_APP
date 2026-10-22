import React, { createContext, useState, useContext } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [favorites, setFavorites] = useState([1, 4]); // Mặc định thích 2 món hot
  const [wonVoucher, setWonVoucher] = useState(null); // Voucher trúng từ minigame

  // Thêm một món vào giỏ
  const addToCart = (item) => {
    setCart((prevCart) => [...prevCart, item]);
  };

  // Xóa một món theo vị trí index
  const removeFromCart = (index) => {
    setCart((prevCart) => prevCart.filter((_, i) => i !== index));
  };

  // Làm sạch giỏ hàng khi đặt hàng thành công
  const clearCart = () => setCart([]);

  // Tính tổng tiền toàn bộ giỏ hàng
  const getTotalAmount = () => {
    return cart.reduce((sum, item) => sum + item.subtotal, 0);
  };

  // Thả tim / Bỏ tim món yêu thích
  const toggleFavorite = (productId) => {
    setFavorites((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const isFavorite = (productId) => favorites.includes(productId);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        getTotalAmount,
        favorites,
        toggleFavorite,
        isFavorite,
        wonVoucher,
        setWonVoucher,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);