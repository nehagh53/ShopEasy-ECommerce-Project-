# ShopEasy – E-Commerce Application

A beginner-friendly BCA full-stack project built to match the uploaded project scope: HTML5, CSS3, Vanilla JavaScript, Node.js, Express, SQLite, bcrypt password hashing, JWT authentication and customer/admin roles.

## Requirements
- Windows 10/11, macOS or Linux
- Node.js 20 LTS or newer (npm is included)
- Visual Studio Code (recommended)
- Internet connection for initial npm install and remote sample product images
- No separate SQLite installation is needed; `better-sqlite3` creates a local database file.

## Features included
- Customer registration, login and logout
- Password hashing with bcrypt
- JWT-protected API routes and admin-only access
- Product catalogue with search, category filter, price sorting and pagination
- Product details page
- Cart add, quantity update and remove
- Checkout with shipping details and Cash on Delivery demo
- Order history, order details and cancellation while status is Placed
- Stock reduction and restoration on cancellation
- Admin dashboard counts
- Admin product add/edit/deactivate, category management and order status updates
- SQLite database schema and sample data (3 categories, 15 products, admin account)
- Responsive layout and server-side validation

## Step-by-step setup (Windows / VS Code)

1. Install Node.js LTS from the official Node.js website: https://nodejs.org/
2. Extract `ShopEasy_ECommerce_Project.zip` to a folder such as `D:\BCA\ShopEasy`.
3. Open VS Code → **File → Open Folder** → choose the extracted `ShopEasy_ECommerce_Project` folder.
4. In VS Code, choose **Terminal → New Terminal**.
5. Install dependencies:
   ```bash
   npm install
   ```
6. Create your environment file:
   - In the project root, copy `.env.example` and rename the copy to `.env`.
   - Open `.env` and change `JWT_SECRET` to a long random secret.
7. Create the database and demo data:
   ```bash
   npm run seed
   ```
   This creates `server/shopeasy.db`.
8. Start the app:
   ```bash
   npm start
   ```
9. Open your browser and visit: http://localhost:3000
10. To stop the server, click the terminal and press **Ctrl + C**.

## Demo administrator account
- Email: `admin@shopeasy.com`
- Password: `Admin@123`

For a normal customer, select **Sign up** and create an account. Do not use the demo password for a real or public deployment.

## Main pages
- `http://localhost:3000/` – Shop / products
- `http://localhost:3000/login.html` – Login
- `http://localhost:3000/register.html` – Register
- `http://localhost:3000/cart.html` – Cart
- `http://localhost:3000/checkout.html` – Checkout
- `http://localhost:3000/orders.html` – Customer orders
- `http://localhost:3000/admin.html` – Admin dashboard (admin login required)

## How to test the project
1. Run `npm run seed` once, then `npm start`.
2. Open the home page; test search, category filter, sorting and pagination.
3. Register a customer account and log in.
4. Add one or more products to the cart.
5. Open Cart → Proceed to checkout. Enter a 10-digit phone number and 6-digit PIN code.
6. Place the order with Cash on Delivery. Note the order ID.
7. Open **My Orders** and test order details and cancellation.
8. Log out. Log in with the admin demo account.
9. Open Admin. Add/edit/deactivate a product, add a category and change an order status.
10. Try opening admin APIs while logged in as a customer; the server should reject access.

## API overview
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Logged in |
| PUT | `/api/auth/profile` | Logged in |
| GET | `/api/products` | Public |
| GET | `/api/products/:id` | Public |
| GET | `/api/categories` | Public |
| POST/PUT/DELETE | `/api/products` and `/api/products/:id` | Admin |
| POST/PUT/DELETE | `/api/categories` and `/api/categories/:id` | Admin |
| GET/POST | `/api/cart` | Customer |
| PUT/DELETE | `/api/cart/:itemId` | Customer |
| POST | `/api/orders` | Customer |
| GET | `/api/orders` | Customer |
| GET | `/api/orders/:id` | Customer owner or admin |
| POST | `/api/orders/:id/cancel` | Customer owner |
| GET | `/api/admin/stats` | Admin |
| GET | `/api/admin/products` | Admin |
| GET | `/api/admin/orders` | Admin |
| PATCH | `/api/admin/orders/:id/status` | Admin |

## Database tables
- `users`
- `categories`
- `products`
- `cart_items`
- `orders`
- `order_items`

The database is created automatically by `server/db.js`. Sample data is inserted by `server/seed.js`.

## Important notes
- Product prices and order totals are stored as whole rupees for this student demo.
- This project does not collect real payments. Cash on Delivery is only a demonstration checkout option.
- Sample product photos load from remote Unsplash image URLs; the app still works if a photo fails to load.
- The JWT secret and default admin credentials must be changed before any public deployment.
- For your viva, understand each module and be ready to explain the database relationships, JWT flow, SQL queries, validation and order transaction.
