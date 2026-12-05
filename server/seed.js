require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./db");

const seed = db.transaction(() => {
  const adminEmail = "admin@shopeasy.com";
  const existingAdmin = db.prepare("SELECT id FROM users WHERE email = ?").get(adminEmail);
  if (!existingAdmin) {
    db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)")
      .run("ShopEasy Admin", adminEmail, bcrypt.hashSync("Admin@123", 10), "admin");
  }

  const categories = ["Electronics", "Fashion", "Home & Kitchen"];
  const insertCategory = db.prepare("INSERT OR IGNORE INTO categories (name) VALUES (?)");
  categories.forEach(c => insertCategory.run(c));

  const count = db.prepare("SELECT COUNT(*) AS count FROM products").get().count;
  if (count === 0) {
    const categoryMap = Object.fromEntries(db.prepare("SELECT id,name FROM categories").all().map(c => [c.name, c.id]));
    const products = [
      ["Wireless Headphones","Comfortable wireless headphones for everyday use.",1499,18,"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700","Electronics"],
      ["Smart Watch","A stylish smart watch with activity tracking.",2199,12,"https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700","Electronics"],
      ["Bluetooth Speaker","Portable speaker for music at home or outdoors.",999,20,"https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=700","Electronics"],
      ["USB-C Charger","Compact fast charger for compatible devices.",599,30,"https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=700","Electronics"],
      ["Classic T-Shirt","Soft everyday cotton T-shirt.",499,25,"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700","Fashion"],
      ["Casual Sneakers","Lightweight shoes for daily walking.",1799,10,"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700","Fashion"],
      ["Travel Backpack","A practical backpack with multiple compartments.",1299,14,"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700","Fashion"],
      ["Sunglasses","Modern sunglasses for sunny days.",699,16,"https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700","Fashion"],
      ["Coffee Mug Set","A simple ceramic mug set for your kitchen.",399,22,"https://images.unsplash.com/photo-1514228742587-6b1558f um0?w=700","Home & Kitchen"],
      ["Table Lamp","Warm bedside lamp for a cosy room.",899,8,"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700","Home & Kitchen"],
      ["Water Bottle","Reusable bottle for school, work and travel.",349,28,"https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=700","Home & Kitchen"],
      ["Storage Basket","A useful basket for home organisation.",299,19,"https://images.unsplash.com/photo-1593085260707-5377ba37f868?w=700","Home & Kitchen"],
      ["Keyboard","Comfortable keyboard for study and office work.",799,11,"https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=700","Electronics"],
      ["Denim Jacket","A versatile jacket for casual outfits.",1999,7,"https://images.unsplash.com/photo-1543076447-215ad9ba6923?w=700","Fashion"],
      ["Non-stick Pan","A practical pan for everyday cooking.",749,13,"https://images.unsplash.com/photo-1584990347449-a8c4c1e7a6e9?w=700","Home & Kitchen"]
    ];
    const insert = db.prepare("INSERT INTO products (name,description,price,stock,image_url,category_id) VALUES (?,?,?,?,?,?)");
    for (const p of products) {
      // Replace any malformed/blocked seed image with a reliable generic image URL.
      const image = p[4].includes("ум0") || p[4].includes(" ум0") ? "https://images.unsplash.com/photo-1514228742587-6b1558f0?w=700" : p[4];
      insert.run(p[0],p[1],p[2],p[3],image,categoryMap[p[5]]);
    }
  }
});
seed();
console.log("Seed completed. Admin login: admin@shopeasy.com / Admin@123");
db.close();
