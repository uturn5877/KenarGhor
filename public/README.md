# KenarGhor Marketplace — Flipkart-style Feature Edition

This local project adds a large set of marketplace features inspired by modern e-commerce platforms such as Flipkart. It is **not an official Flipkart clone** and does not use Flipkart branding or private APIs.

## Included
- Customer registration/login/logout
- Customer, seller and admin roles
- Product search + autocomplete suggestions
- Categories, brand, price and rating filters
- Sorting by relevance, price, discount and newest
- Product discounts and final prices
- Product detail pages
- Wishlist
- Recently viewed products
- Compare list (up to 3 products in browser storage)
- Cart quantity management
- Saved delivery addresses
- Checkout
- COD, bKash/Nagad transaction-ID demo flows
- Coupon validation and automatic delivery fee/free-delivery rule
- Order history
- Order cancellation
- Order tracking timeline
- Return request for delivered orders
- Notifications
- Product reviews and ratings
- Seller center with product/image upload and sales stats
- Admin dashboard, fulfillment status updates, users and coupons
- SQLite database with password hashing and JWT login cookie
- Responsive mobile-friendly UI

## Run

1. Install Node.js 22 LTS.
2. Open a terminal in this folder.
3. Run:

```bash
npm install
npm start
```

4. Open `http://localhost:3000`

Default admin login is controlled by `.env`:
- `ADMIN_EMAIL` (default: `admin@kenarghor.local`)
- `ADMIN_PASSWORD` (default: `ChangeMe123!`)
- `JWT_SECRET` (change this before production)

## Important for production
Real card/bKash/Nagad payment, SMS/OTP, courier APIs, email, CDN/object storage, fraud protection and KYC are not included as live integrations. They require provider credentials and server-side integration. The bKash/Nagad flow here only records a transaction ID.
