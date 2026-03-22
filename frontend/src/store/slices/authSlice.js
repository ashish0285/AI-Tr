import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../../services/api';

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await authApi.login(credentials);
    localStorage.setItem('accessToken', data.data.accessToken);
    localStorage.setItem('refreshToken', data.data.refreshToken);
    return data.data.user;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed');
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try { await authApi.logout(); } catch {}
  localStorage.clear();
});

export const loadUser = createAsyncThunk('auth/loadUser', async (_, { rejectWithValue }) => {
  try {
    const { data } = await authApi.verify();
    return data.data.user;
  } catch {
    return rejectWithValue(null);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: null, loading: false, error: null, initialized: false },
  reducers: {
    clearError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending,     (s) => { s.loading = true;  s.error = null; })
      .addCase(login.fulfilled,   (s, a) => { s.loading = false; s.user = a.payload; })
      .addCase(login.rejected,    (s, a) => { s.loading = false; s.error = a.payload; })
      .addCase(logout.fulfilled,  (s) => { s.user = null; })
      .addCase(loadUser.fulfilled,  (s, a) => { s.user = a.payload; s.initialized = true; })
      .addCase(loadUser.rejected,   (s) => { s.user = null; s.initialized = true; });
  },
});

export const { clearError } = authSlice.actions;
export default authSlice.reducer;
