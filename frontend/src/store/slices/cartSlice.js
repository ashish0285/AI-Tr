import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cartApi } from '../../services/api';

export const fetchCart = createAsyncThunk('cart/fetch', async () => {
  const { data } = await cartApi.get();
  return data.data;
});

export const addToCart = createAsyncThunk('cart/add', async (payload) => {
  const { data } = await cartApi.addItem(payload);
  return data.data.cart;
});

export const removeFromCart = createAsyncThunk('cart/remove', async (productId) => {
  const { data } = await cartApi.removeItem(productId);
  return data.data.cart;
});

export const clearCart = createAsyncThunk('cart/clear', async () => {
  await cartApi.clear();
});

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], total: '0.00', loading: false },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending,    (s) => { s.loading = true; })
      .addCase(fetchCart.fulfilled,  (s, a) => { s.loading = false; s.items = a.payload.cart.items; s.total = a.payload.total; })
      .addCase(addToCart.fulfilled,  (s, a) => { s.items = a.payload.items; })
      .addCase(removeFromCart.fulfilled, (s, a) => { s.items = a.payload.items; })
      .addCase(clearCart.fulfilled,  (s) => { s.items = []; s.total = '0.00'; });
  },
});

export default cartSlice.reducer;
