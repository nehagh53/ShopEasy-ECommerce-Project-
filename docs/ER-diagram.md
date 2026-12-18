# ShopEasy - ER Diagram

```mermaid
erDiagram
    USERS ||--o{ CART_ITEMS : "has"
    USERS ||--o{ ORDERS : "places"
    CATEGORIES ||--o{ PRODUCTS : "contains"
    PRODUCTS ||--o{ CART_ITEMS : "added to"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    PRODUCTS ||--o{ ORDER_ITEMS : "ordered as"

    USERS {
        int id PK
        text name
        text email UK
        text password_hash
        text role "customer | admin"
        text phone
        text address
        text created_at
    }
    CATEGORIES {
        int id PK
        text name UK
    }
    PRODUCTS {
        int id PK
        int category_id FK
        text name
        text description
        int price "paise"
        int stock
        text image_url
        int is_active
        text created_at
    }
    CART_ITEMS {
        int id PK
        int user_id FK
        int product_id FK
        int quantity "UNIQUE(user_id, product_id)"
    }
    ORDERS {
        int id PK
        int user_id FK
        int total_amount "paise"
        text status "Placed | Shipped | Delivered | Cancelled"
        text shipping_name
        text shipping_phone
        text shipping_address
        text shipping_city
        text shipping_pincode
        text payment_method "COD"
        text created_at
    }
    ORDER_ITEMS {
        int id PK
        int order_id FK
        int product_id FK
        int quantity
        int unit_price "price at order time"
    }
```

Relationships: a category has many products; a user has many cart items and many orders; an order has many order items; each order item refers to one product.
