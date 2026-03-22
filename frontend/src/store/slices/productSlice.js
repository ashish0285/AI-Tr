import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { productApi } from '../../services/api';

export const fetchProducts = createAsyncThunk('products/fetch', async (params) => {
  const { data } = await productApi.list(params);
  return data.data;
});

export const fetchProduct = createAsyncThunk('products/fetchOne', async (id) => {
  const { data } = await productApi.get(id);
  return data.data.product;
});

const productSlice = createSlice({
  name: 'products',
  initialState: { items: [], total: 0, current: null, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending,   (s) => { s.loading = true; })
      .addCase(fetchProducts.fulfilled, (s, a) => { s.loading = false; s.items = a.payload.products; s.total = a.payload.total; })
      .addCase(fetchProducts.rejected,  (s) => { s.loading = false; })
      .addCase(fetchProduct.pending,    (s) => { s.loading = true; })
      .addCase(fetchProduct.fulfilled,  (s, a) => { s.loading = false; s.current = a.payload; })
      .addCase(fetchProduct.rejected,   (s) => { s.loading = false; });
  },
});

export default productSlice.reducer;
