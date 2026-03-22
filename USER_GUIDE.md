# User Guide – E-Commerce Microservices Platform

Welcome to the e-commerce platform! This guide covers how to use the system as different user types.

---

## 🎯 Quick Start

### Access the Platform
Open **http://localhost** in your browser.

You'll see the React frontend – a modern e-commerce interface.

---

## 👤 User Roles

The platform has three user roles:

| Role | Can Do | Typical User |
|------|--------|--------------|
| **Buyer** | Browse products, add to cart, place orders, write reviews, manage wishlist | Regular customer |
| **Seller** | List products, manage inventory, fulfill orders, view sales | Merchant/vendor |
| **Admin** | Full system access, manage users, view all orders, update roles | Platform owner |

---

## 📝 Registration & Login

### Register as Buyer or Seller

1. Click **"Sign Up"** (top right)
2. Fill in:
   - **Name**: Your full name
   - **Email**: Unique email address
   - **Password**: Minimum 8 characters
   - **Role**: Select `buyer` or `seller`
3. Submit
4. Check your email (in development, check Mailtrap or console logs) for verification link
5. Click verification link to activate account

**Note**: Email verification is required for sellers. Buyers can browse without verification but need it to purchase.

---

## 🔐 Login

1. Click **"Sign In"**
2. Enter **email** and **password**
3. Click **"Sign In"**
4. You'll receive:
   - **Access token** (stored in memory, expires in 15 minutes)
   - **Refresh token** (stored in localStorage, valid 7 days)

The access token is used automatically in API requests. When it expires, the app automatically uses the refresh token to get a new access token.

---

## 🛍️ Buyer Experience

### Browse Products

**Homepage**:
- Featured products
- Categories sidebar
- Search bar (by product name/description)

**Product List** (`/products`):
- Filters: category, price range, rating
- Sorting: price low→high, high→low, newest, best rating
- Pagination: 20 products per page
- Click product card to view details

**Product Detail** (`/products/:id`):
- Name, description, price, stock quantity
- Multiple images (if available)
- Seller information
- Average rating + review count
- **Add to Cart** button (requires login)
- **Write Review** button (requires purchase)

### Shopping Cart

**Access**: Click cart icon (top right) or `/cart`

**Operations**:
- **Add to Cart**: From product page, select quantity, click "Add to Cart"
- **Edit Quantity**: In cart, use +/- buttons or delete and re-add
- **Remove Item**: Click trash icon
- **Clear Cart**: "Clear All" button

**Cart Details**:
- Product name, image, price
- Quantity selector
- Line total (price × quantity)
- **Cart Total** (sum of all items)
- **Proceed to Checkout** button

**Note**: Cart saved in Redis with 7-day TTL. If you close browser and reopen within 7 days, cart items persist.

---

### Checkout & Orders

#### Step 1: Checkout
From cart page, click **"Checkout"**

If not logged in → redirect to login

#### Step 2: Shipping Address
Fill in:
- Street address
- City
- State
- ZIP code
- Country
- Save as default (optional)

#### Step 3: Payment
Click **"Pay with Stripe"** – opens Stripe Checkout (test mode uses test cards)

**Test Cards** (Stripe):
- Successful payment: `4242 4242 4242 4242`, any future expiry, any CVC
- Payment declined: `4000 0000 0000 0002`

#### Step 4: Order Confirmation
After successful payment:
- Order status: **pending** → **confirmed**
- Redirect to order detail page
- Confirmation email sent (in dev, check logs)
- Cart cleared

---

### My Orders

**Access**: Account dropdown → **"My Orders"**

**Order List**:
- Order ID
- Date
- Status: `pending`, `confirmed`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded`
- Total amount
- Payment status: `unpaid`, `paid`, `refunded`

**Order Detail** (`/orders/:id`):
- Items: product name, quantity, unit price, product snapshot at time of order
- Shipping address
- Tracking number (if available)
- Payment method
- Cancel order button (only if status is `pending` or `confirmed`)

---

### Reviews & Wishlist

#### Write a Review
1. Go to **My Orders**
2. Find order containing purchased product
3. Click **"Review"** next to item
4. Rate 1-5 stars
5. Write title and optional body
6. Submit

**Note**: Can only review products you've purchased (verified by order items).

#### Wishlist
- On product page, click **heart icon** to add to wishlist
- Access wishlist: Account dropdown → **"Wishlist"**
- Remove items from wishlist
- Move to cart directly from wishlist

---

### Account Settings

**Access**: Account dropdown → **"Profile"**

**Edit Profile**:
- Update name
- Update email (requires re-verification)
- Change password (provide current password)

**Addresses**:
- Save multiple addresses (home, work, etc.)
- Delete old addresses
- Set default address

---

## 🏪 Seller Experience

Sellers can list products and fulfill orders.

### Dashboard

**Access**: Login as seller → Dashboard page

**Stats**:
- Total products listed
- Active products
- Total sales (revenue)
- Orders to fulfill

---

### List a Product

1. Click **"Sell"** in header or **"Add Product"** in seller dashboard
2. Fill product form:
   - **Name**: Product title
   - **Category**: Select from list (Electronics, Clothing, etc.)
   - **Description**: Detailed description
   - **Price**: Numerical (2 decimal places)
   - **Compare at price** (optional): Original price for discount display
   - **Stock quantity**: Available inventory
   - **SKU** (optional): Stock keeping unit code
   - **Images**: Upload multiple images (URLs – in future: file upload to S3/Cloudinary)
3. Click **"Publish"**

Product is now visible to buyers on homepage and product listings.

---

### Manage Products

**My Products** page:
- List of all your products
- Edit: Change price, stock, description, images
- Delete: Remove product (only if no orders placed)
- Toggle active/inactive: Hide from marketplace

**Inventory Alerts**: Low stock warnings (configurable threshold)

---

### Order Fulfillment

**Incoming Orders**:
- When buyer places order, you receive notification (email/webhook)
- Order appears in **"Orders to Fulfill"** panel

**Order Processing**:
1. View order details
2. Confirm stock availability
3. Update status: `pending` → `confirmed` → `processing`
4. Enter tracking number (when shipped)
5. Mark as `shipped`
6. Buyer receives shipping notification

**Important**: Order status transitions:
- `pending` → `confirmed` or `cancelled`
- `confirmed` → `processing` or `cancelled`
- `processing` → `shipped`
- `shipped` → `delivered` (buyer can also confirm delivery)

---

### Sales & Analytics

**Reports** (future):
- Revenue over time
- Best-selling products
- Order volume
- Customer acquisition

---

## 👨‍💼 Admin Panel

Admins have full access to all data and settings.

### User Management

**Access**: Admin sidebar → **Users**

**Actions**:
- **View all users**: List with roles, email verification status
- **Edit user**: Change role (buyer ↔ seller ↔ admin), toggle active/inactive
- **Delete user** (soft delete recommended)
- **Reset password** (send reset email)

---

### Category Management

**Access**: Admin → **Categories**

**CRUD**:
- Create category: Name, slug (auto-generated), description, parent category (for hierarchy)
- Edit category: Change name, description, parent
- Delete category: Only if no products assigned

**Initial Categories** (pre-seeded):
- Electronics
- Clothing
- Home & Kitchen
- Books
- Sports
- Beauty
- Toys & Games
- Grocery

---

### Product Oversight

**All Products**:
- View all products (including all sellers)
- Edit any product
- Remove inappropriate products
- Force product inactive

---

### Order Management

**All Orders**:
- View every order on platform
- Filter by status, date range, buyer, seller
- Manual status updates (override)
- Issue refunds (marks payment as refunded, returns order to cancelled)
- Export orders (CSV)

---

### Financial Overview

**Access**: Admin → **Dashboard**

**Metrics**:
- Total GMV (Gross Merchandise Value)
- Platform commission (if implemented)
- Payouts to sellers
- Refund rate
- Top selling products/categories

---

### System Settings

**Configure**:
- Site name, logo
- Commission rates (future)
- Email templates
- SMS notifications toggle

---

## 🔧 Advanced Features

### Search

**Search bar** (top):
- Searches product name and description
- Results ordered by relevance (PostgreSQL full-text search)
- Filter by category inline

**Advanced Filters** (on product listing page):
- Price range (slider)
- Minimum rating (4+ stars, etc.)
- In stock only

---

### Notifications

**Types**:
- Order confirmation
- Order status updates (shipped, delivered)
- Payment successful/failed
- New review on your product
- Low stock alert

**Delivery**: In-app (notification bell) + email

---

### Wishlist

- Add products to wishlist from product page (heart icon)
- View all wishlisted items
- Move items to cart
- Remove items
- Share wishlist (future)

---

### Reviews & Ratings

- Only verified buyers (order completed) can review
- One review per product per user (can update)
- Rating: 1-5 stars
- Review includes title, body, date
- Average rating displayed on product detail
- Seller can reply to reviews (future)

---

## 🔒 Security & Privacy

### Password Requirements
- Minimum 8 characters
- Mix of letters, numbers, symbols recommended
- Bcrypt hashing (one-way)

### Session Management
- Access token: 15 minutes (stored in memory)
- Refresh token: 7 days (stored in localStorage, Redis-backed)
- Logout: Client deletes refresh token; server deletes Redis entry

### Data Privacy
- Only necessary data collected (email, name for orders)
- No sharing with third parties
- GDPR compliance (future: data export/delete)

---

## 🆘 Troubleshooting

### Can't Login?
- Verify email (check spam folder)
- Reset password if forgotten
- Ensure caps lock off

### Payment Failed?
- Check Stripe test card numbers above
- Ensure sufficient balance (test cards have unlimited)
- Try different browser (browser extension interference)

### Order Not Appearing?
- Refresh page (order status updates asynchronously)
- Check email for confirmation
- Contact support if payment was charged but order not created

### Product Not Showing?
- Seller: Check if product is "active" (not draft)
- Check category filters
- Clear browser cache

### 404 Errors on Refresh?
React SPA routing – refreshing on a /products/123 route should still work (nginx config handles this). If 404 persists, check Nginx is correctly configured with `try_files $uri /index.html;`

---

## 📱 Mobile Experience

The frontend is responsive:
- Mobile-friendly navigation (hamburger menu)
- Touch-friendly cart and checkout
- Optimized images

---

## 🎨 Customization (Future)

- Theme colors (light/dark mode)
- Preferred currency
- Language (i18n)
- Notification preferences (email, SMS, push)

---

## 💳 Payment Methods

Currently: **Stripe** (credit/debit cards)

Future:
- PayPal
- Apple Pay / Google Pay
- Cash on Delivery

---

## 📦 Shipping

**Shipping cost**: Calculated by seller (flat rate or weight-based)

**Tracking**:
- Seller enters tracking number when marking as shipped
- Buyer can track from order detail
- Integration with FedEx/UPS/DHL APIs (future)

---

## 🏠 FAQ

### General

**Q: Is this platform free to use?**
A: As a demo, yes! In production, sellers might pay commission.

**Q: How do I become a seller?**
A: Register with role "seller" and complete profile (store name, description).

**Q: Can I change my role later?**
A: Currently only admin can change roles. Contact platform admin.

---

### Buying

**Q: How do I cancel an order?**
A: Go to order detail → "Cancel Order" (only available for pending/confirmed orders). Refund processed via Stripe if payment already captured.

**Q: How long does delivery take?**
A: Sellers set their own shipping times. Check product description or contact seller.

**Q: Can I return a product?**
A: Return policy is set by sellers. Contact seller directly through platform messaging (future).

---

### Selling

**Q: When do I get paid?**
A: Payouts are processed weekly (future implementation). Currently manual.

**Q: Can I edit an order?**
A: No, orders are immutable. Issue refund and create new order if needed.

**Q: How do I handle returns/refunds?**
A: As seller, you manage returns. If buyer returns, issue refund via Stripe dashboard and update order status to refunded.

---

### Technical

**Q: Which browsers are supported?**
A: Latest Chrome, Firefox, Safari, Edge.

**Q: Are my payments secure?**
A: Yes. Payments processed by Stripe (PCI DSS compliant). We never store full card numbers.

**Q: Is my data encrypted?**
A: Passwords hashed with bcrypt. All traffic HTTPS (in production). Database encrypted at rest (if configured).

---

## 🛠️ For Developers (API Usage)

If you want to build a mobile app or integrate with this platform:

### API Base URL
```
http://localhost/api
```

### Authentication
Include `Authorization: Bearer <access_token>` header for protected endpoints.

### Endpoint Overview

#### Auth Service (3001)
```
POST /api/auth/register     { name, email, password, role? }
POST /api/auth/login        { email, password }
POST /api/auth/refresh      { refreshToken }
POST /api/auth/verify/:token  (email verification)
GET  /api/auth/me          (requires auth)
```

#### Users Service (3002)
```
GET  /api/users/profile    (own profile)
PUT  /api/users/profile    { name, ... }
GET  /api/users           (admin only, list all)
PUT  /api/users/:id/role  (admin only, change role)
```

#### Products Service (3003)
```
GET  /api/products        (list, supports ?category, ?minPrice, ?maxPrice, ?page, ?limit)
GET  /api/products/:id
POST /api/products        (seller only) { name, categoryId, description, price, stock, images? }
PUT  /api/products/:id    (seller only, own products)
DELETE /api/products/:id  (seller only, if no orders)
GET  /api/categories      (all categories)
```

#### Orders Service (3004)
```
GET  /api/orders          (user's orders or all for admin)
GET  /api/orders/:id
POST /api/orders         { shippingAddress, items: [{productId, quantity}] }
PUT  /api/orders/:id/status  (seller/admin) { status: 'confirmed'|'processing'|'shipped'|'delivered'|'cancelled' }
POST /api/orders/:id/cancel  (buyer, if pending/confirmed)
```

#### Cart Service (3005)
```
GET    /api/cart
POST   /api/cart/items    { productId, quantity }
PUT    /api/cart/items/:itemId  { quantity }
DELETE /api/cart/items/:itemId
DELETE /api/cart/clear
```

#### Payments Service (3006)
```
POST /api/payments/intent  { orderId, amount } → returns { clientSecret }
POST /api/payments/webhook  (Stripe webhook, internal only)
GET  /api/payments/order/:orderId
```

---

## 📊 Status Codes

| Code | Meaning | When |
|------|---------|------|
| 200 | OK | Successful GET/PUT |
| 201 | Created | Successful POST |
| 400 | Bad Request | Validation error, missing fields |
| 401 | Unauthorized | No/missing/invalid token |
| 403 | Forbidden | Insufficient permissions (role) |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate resource (email exists) |
| 429 | Too Many Requests | Rate limited |
| 500 | Internal Server Error | Something broke on our end |

---

## 🎯 Sample User Journeys

### Buyer Journey
1. Register as buyer → verify email
2. Browse products, filter by category
3. Add 3 items to cart
4. Checkout, enter shipping address
5. Pay with Stripe test card `4242...`
6. View order in "My Orders"
7. Receive email confirmation
8. Seller ships → tracking appears
9. Mark as delivered
10. Write review for purchased product
11. Add other products to wishlist

### Seller Journey
1. Register as seller → verify email (admin approval may be needed)
2. Complete seller profile (store name, description)
3. Add first product:
   - Name: "Handmade Leather Wallet"
   - Category: Clothing → Accessories
   - Price: $49.99
   - Stock: 50
   - Upload images (URLs)
4. Publish → product appears on homepage
5. Buyer orders product
6. Receive order notification
7. Package and ship, enter tracking number
8. Mark as shipped → buyer notified
9. Receive payment (weekly payout in production)
10. Buyer leaves review → 5 stars!

### Admin Journey
1. Login as admin (pre-seeded in DB or self-assign via DB update)
2. View dashboard: total users, orders, GMV
3. Manage users: Promote buyer to seller, deactivate spam accounts
4. Review categories: Add "Home Decor" subcategory under "Home & Kitchen"
5. View all orders: Identify patterns, intervene on disputes
6. Generate sales reports (future CSV export)

---

## 🚀 Getting Help

- **Documentation**: See `SETUP.md`, `ARCHITECTURE.md` in project repo
- **Technical Issues**: Check `docker compose logs -f [service]`
- **Bug Reports**: Open GitHub issue with logs and reproduction steps

---

Enjoy building and using your e-commerce platform! 🛒🎉

---

Last Updated: 2026-03-22