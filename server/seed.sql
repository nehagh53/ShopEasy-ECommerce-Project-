-- Sample data: 4 categories and 16 products. The admin user is created by server/db.js (needs bcrypt).

INSERT OR IGNORE INTO categories (name) VALUES
  ('Electronics'),
  ('Fashion'),
  ('Books'),
  ('Home & Kitchen');

INSERT INTO products (category_id, name, description, price, stock, image_url) VALUES
  ((SELECT id FROM categories WHERE name = 'Electronics'), 'Wireless Earbuds', 'True wireless earbuds with 20-hour battery life and a compact charging case.', 199900, 25, 'https://picsum.photos/seed/earbuds/480/360'),
  ((SELECT id FROM categories WHERE name = 'Electronics'), 'Smart Watch', 'Fitness smart watch with heart-rate monitor, sleep tracking and 5-day battery.', 349900, 12, 'https://picsum.photos/seed/smartwatch/480/360'),
  ((SELECT id FROM categories WHERE name = 'Electronics'), 'Bluetooth Speaker', 'Portable water-resistant speaker with deep bass and 12 hours of playtime.', 249900, 18, 'https://picsum.photos/seed/speaker/480/360'),
  ((SELECT id FROM categories WHERE name = 'Electronics'), 'Power Bank 10000mAh', 'Slim fast-charging power bank with dual USB output.', 129900, 40, 'https://picsum.photos/seed/powerbank/480/360'),
  ((SELECT id FROM categories WHERE name = 'Electronics'), 'Mechanical Keyboard', 'Compact tactile mechanical keyboard with backlight and USB-C.', 289900, 3, 'https://picsum.photos/seed/keyboard/480/360'),
  ((SELECT id FROM categories WHERE name = 'Fashion'), 'Cotton Casual T-Shirt', 'Soft 100% cotton regular-fit t-shirt, available in many colours.', 49900, 60, 'https://picsum.photos/seed/tshirt/480/360'),
  ((SELECT id FROM categories WHERE name = 'Fashion'), 'Slim Fit Denim Jeans', 'Stretch denim jeans with a modern slim fit and durable stitching.', 119900, 30, 'https://picsum.photos/seed/jeans/480/360'),
  ((SELECT id FROM categories WHERE name = 'Fashion'), 'Running Shoes', 'Lightweight breathable running shoes with cushioned sole.', 229900, 20, 'https://picsum.photos/seed/shoes/480/360'),
  ((SELECT id FROM categories WHERE name = 'Fashion'), 'Canvas Backpack', 'Spacious 25L backpack with laptop sleeve and water-resistant fabric.', 89900, 0, 'https://picsum.photos/seed/backpack/480/360'),
  ((SELECT id FROM categories WHERE name = 'Books'), 'The Pragmatic Programmer', 'Classic guide to becoming a better, more effective software developer.', 59900, 15, 'https://picsum.photos/seed/book1/480/360'),
  ((SELECT id FROM categories WHERE name = 'Books'), 'Clean Code', 'A handbook of agile software craftsmanship by Robert C. Martin.', 54900, 10, 'https://picsum.photos/seed/book2/480/360'),
  ((SELECT id FROM categories WHERE name = 'Books'), 'Atomic Habits', 'Practical strategies to build good habits and break bad ones.', 39900, 50, 'https://picsum.photos/seed/book3/480/360'),
  ((SELECT id FROM categories WHERE name = 'Books'), 'JavaScript: The Good Parts', 'Concise guide to the beautiful, elegant features of JavaScript.', 34900, 4, 'https://picsum.photos/seed/book4/480/360'),
  ((SELECT id FROM categories WHERE name = 'Home & Kitchen'), 'Stainless Steel Water Bottle', '1-litre insulated bottle that keeps drinks cold for 24 hours.', 74900, 35, 'https://picsum.photos/seed/bottle/480/360'),
  ((SELECT id FROM categories WHERE name = 'Home & Kitchen'), 'Non-Stick Cookware Set', '3-piece non-stick cookware set suitable for gas and induction.', 179900, 8, 'https://picsum.photos/seed/cookware/480/360'),
  ((SELECT id FROM categories WHERE name = 'Home & Kitchen'), 'LED Desk Lamp', 'Adjustable LED desk lamp with 3 brightness modes and USB charging port.', 69900, 22, 'https://picsum.photos/seed/lamp/480/360');
