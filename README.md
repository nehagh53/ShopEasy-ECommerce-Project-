# ShopEasy - E-Commerce Application (MVP)

A small full-stack online shop built from the *ShopEasy Internship Project Scope Document*.
Customers browse products, add them to a cart and place **Cash on Delivery** orders. An admin manages
products, categories and order status.

**Stack:** HTML5 + CSS3 + vanilla JavaScript (Fetch API) | Node.js + Express | SQLite (`better-sqlite3`) | bcrypt + JWT

## Features
| Area | What is implemented |
|------|---------------------|
| Auth | Register, login, logout, JWT-protected APIs, bcrypt-hashed passwords, customer/admin roles (403 for wrong role), profile page |
| Catalogue | Responsive product grid, partial-name search, category filter, price sort, pagination (8/page), product detail page, out-of-stock blocking |
| Cart | Add / change quantity (never above stock) / remove, line + grand totals, live navbar badge |
| Checkout | Validated shipping form, COD only, **single DB transaction** (order + items + stock reduction + cart cleared), confirmation page |
| Orders | My Orders with status badges and details, customer cancel while *Placed* (stock restored) |
| Admin | Dashboard counts, product CRUD (soft delete), category CRUD, all orders + status update (Placed -> Shipped -> Delivered, or Cancelled), low-stock highlight |

All P1, P2 and P3 requirements from the scope document are covered.

## Quick start
Requires **Node.js 18+**.

```bash
npm install
cp .env.example .env        # Windows: copy .env.example .env   (then edit JWT_SECRET)
npm start
```
Open **http://localhost:3000**. On first start the database file `server/shopeasy.db` is created automatically
from `server/schema.sql`, filled with `server/seed.sql` (4 categories, 16 products) and an admin user is added.

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@shopeasy.com` | `Admin@123` |
| Customer | register your own on the Register page | min 6 chars |

(Admin credentials come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`.)
`npm run reset-db` deletes the database and recreates it from scratch.

> **bcrypt note:** the project uses `bcryptjs` - the same algorithm as `bcrypt` but pure JavaScript, so it installs
> without a C++ build toolchain. To switch, `npm i bcrypt`, remove `bcryptjs`, and change the `require` in
> `authController.js` and `db.js`.

## Project structure
```
shopeasy/
|-- server/
|   |-- app.js              Express setup, routes, JSON error handler
|   |-- config.js           loads .env
|   |-- db.js               SQLite connection, runs schema/seed, creates admin
|   |-- schema.sql / seed.sql
|   |-- middleware/         auth.js (JWT + roles), adminOnly.js, validate.js
|   |-- routes/             auth, product, category, cart, order, admin
|   `-- controllers/        business logic (SQL is parameterized everywhere)
|-- public/                 static frontend (served by Express)
|   |-- css/style.css
|   |-- js/                 common.js (api(), navbar, helpers) + one script per page
|   |-- index.html, product.html, login.html, register.html, cart.html,
|   |   checkout.html, success.html, orders.html, profile.html
|   `-- admin/              dashboard.html, products.html, categories.html, orders.html
|-- docs/                   ER-diagram.md / .png, Postman collection
|-- .env.example, package.json, README.md
```

## REST API
All responses are JSON. Codes: 200/201 success, 400 validation, 401 not logged in, 403 forbidden, 404 not found, 500 server error.
Errors look like `{ "error": "message", "details": { "field": "message" } }`. Prices are integers in **paise** (100 paise = Rs 1).

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | /api/auth/register | Register `{name,email,password}` | Public |
| POST | /api/auth/login | Login, returns `{token,user}` | Public |
| GET / PUT | /api/auth/me | Current user / update name, phone, address | Logged in |
| GET | /api/products | `?search=&category=&page=&limit=&sort=price_asc\|price_desc\|newest` | Public |
| GET | /api/products/:id | Product details | Public |
| POST / PUT / DELETE | /api/products(/:id) | Create / update / deactivate product | Admin |
| GET | /api/categories | List (with product counts) | Public |
| POST / PUT / DELETE | /api/categories(/:id) | Manage categories | Admin |
| GET | /api/cart | Cart with totals | Customer |
| POST | /api/cart | Add `{productId, quantity}` | Customer |
| PUT / DELETE | /api/cart/:itemId | Update quantity / remove | Customer |
| POST | /api/orders | Checkout `{name,phone,address,city,pincode}` | Customer |
| GET | /api/orders | My orders (paginated) | Customer |
| GET | /api/orders/:id | Order with items | Owner / Admin |
| POST | /api/orders/:id/cancel | Cancel while *Placed* | Customer |
| GET | /api/admin/orders | All orders (`?status=&page=`) | Admin |
| PATCH | /api/admin/orders/:id/status | `{status}` Placed->Shipped->Delivered (or Cancelled) | Admin |
| GET | /api/admin/stats | Dashboard counts | Admin |
| GET | /api/admin/products | All products incl. inactive | Admin |

Import `docs/ShopEasy.postman_collection.json` into Postman and run the folders top to bottom
(login requests store the JWT in collection variables automatically).

## Security and quality notes
- Passwords hashed with bcrypt; JWT secret read from `.env` (never hard-coded).
- Every SQL statement is parameterized; search input has `LIKE` wildcards escaped.
- User content is escaped (`esc()`) before it is written into the DOM; image URLs must be `http(s)://` or `/`.
- Roles are checked **on the server** (user is re-loaded from the DB for each request), not trusted from the client.
- Inputs are validated on the client and again on the server (`middleware/validate.js`).
- Stock changes only happen inside transactions, and the stock `UPDATE` is guarded (`stock >= qty`).

## Design decisions
- `orders` has extra `shipping_city` and `shipping_pincode` columns (the checkout form needs them).
- Deleting a product **deactivates** it (`is_active = 0`) so old orders keep a valid product reference.
- Customers cannot cancel after shipping; admins can cancel *Placed* or *Shipped* orders (stock is restored).
  *Delivered* and *Cancelled* are final. Cancelled orders are excluded from "total sales".
- Admin accounts cannot use the cart/checkout (customer-only APIs).
- Product images use `picsum.photos` placeholders (internet needed); a "No image" graphic shows if one fails to load.

## Suggested Git workflow
```bash
git init && git add . && git commit -m "Initial project setup"
# then commit per feature: schema+seed, auth API, product API, cart, checkout, admin, polish ...
```
