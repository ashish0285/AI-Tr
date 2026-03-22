import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loadUser } from './store/slices/authSlice';

import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Profile from './pages/Profile';
import AdminDashboard from './pages/admin/Dashboard';
import SellerDashboard from './pages/seller/Dashboard';
import SellerProducts from './pages/seller/Products';

const PrivateRoute = ({ children, roles }) => {
  const { user, initialized } = useSelector((s) => s.auth);
  if (!initialized) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" />;
  return children;
};

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(loadUser());
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Navbar />
      <main style={{ minHeight: '80vh', padding: '0 1rem' }}>
        <Routes>
          {/* Public */}
          <Route path="/"                 element={<Home />} />
          <Route path="/login"            element={<Login />} />
          <Route path="/register"         element={<Register />} />
          <Route path="/products"         element={<Products />} />
          <Route path="/products/:id"     element={<ProductDetail />} />

          {/* Buyer */}
          <Route path="/cart"             element={<PrivateRoute><Cart /></PrivateRoute>} />
          <Route path="/checkout"         element={<PrivateRoute roles={['buyer']}><Checkout /></PrivateRoute>} />
          <Route path="/orders"           element={<PrivateRoute><Orders /></PrivateRoute>} />
          <Route path="/profile"          element={<PrivateRoute><Profile /></PrivateRoute>} />

          {/* Seller */}
          <Route path="/seller"           element={<PrivateRoute roles={['seller']}><SellerDashboard /></PrivateRoute>} />
          <Route path="/seller/products"  element={<PrivateRoute roles={['seller']}><SellerProducts /></PrivateRoute>} />

          {/* Admin */}
          <Route path="/admin"            element={<PrivateRoute roles={['admin']}><AdminDashboard /></PrivateRoute>} />

          <Route path="*"                 element={<Navigate to="/" />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
