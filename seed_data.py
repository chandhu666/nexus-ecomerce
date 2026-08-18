import random
import uuid
from datetime import datetime, timedelta
from database import init_db, get_db_connection

PRODUCTS_SEED = [
    {
        "name": "Aura Pro Wireless ANC Headphones",
        "category": "Audio",
        "price": 249.99,
        "original_price": 299.99,
        "rating": 4.9,
        "stock": 42,
        "badge": "Bestseller",
        "is_featured": 1,
        "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
        "description": "Studio-grade active noise cancelling headphones with 40-hour battery life, spatial audio, and ultra-soft memory foam earcups."
    },
    {
        "name": "Chronos Ultra Smart Watch S2",
        "category": "Wearables",
        "price": 199.50,
        "original_price": 249.00,
        "rating": 4.8,
        "stock": 28,
        "badge": "Hot",
        "is_featured": 1,
        "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80",
        "description": "AMOLED always-on display with ECG heart rate monitor, dual-GPS tracking, and 50m water resistance rating."
    },
    {
        "name": "CyberDeck Mechanical Keychron RGB",
        "category": "Gaming",
        "price": 129.99,
        "original_price": 159.99,
        "rating": 4.7,
        "stock": 15,
        "badge": "Popular",
        "is_featured": 1,
        "image_url": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80",
        "description": "Gateron Hot-swappable tactile switches, per-key RGB backlighting, aircraft aluminum frame, and wireless Bluetooth 5.2."
    },
    {
        "name": "Lumix Ambient Desk Lamp AI",
        "category": "Smart Home",
        "price": 79.99,
        "original_price": 99.99,
        "rating": 4.6,
        "stock": 60,
        "badge": "Eco Friendly",
        "is_featured": 0,
        "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&auto=format&fit=crop&q=80",
        "description": "Circadian rhythm auto-dimming LED lamp with built-in Qi wireless fast charging pad and touch brightness slider."
    },
    {
        "name": "Nexus Precision Ergonomic Mouse",
        "category": "Electronics",
        "price": 89.95,
        "original_price": 109.95,
        "rating": 4.8,
        "stock": 35,
        "badge": None,
        "is_featured": 0,
        "image_url": "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=600&auto=format&fit=crop&q=80",
        "description": "40,000 DPI Darkfield optical sensor, electromagnetic hyper-fast scroll wheel, and ergonomic palm support for zero wrist fatigue."
    },
    {
        "name": "Vortex 4K Portable Touch Monitor 15.6\"",
        "category": "Electronics",
        "price": 319.00,
        "original_price": 379.00,
        "rating": 4.9,
        "stock": 12,
        "badge": "Pro",
        "is_featured": 1,
        "image_url": "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600&auto=format&fit=crop&q=80",
        "description": "Ultra-thin 100% sRGB IPS panel with 10-point capacitive multi-touch, USB-C single cable connectivity, and smart magnetic cover."
    },
    {
        "name": "Pulse Bass Mini Bluetooth Speaker",
        "category": "Audio",
        "price": 49.99,
        "original_price": 69.99,
        "rating": 4.5,
        "stock": 80,
        "badge": "Sale",
        "is_featured": 0,
        "image_url": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&auto=format&fit=crop&q=80",
        "description": "IP67 waterproof rating with dual passive radiators, 360-degree surround sound, and 18-hour continuous playback."
    },
    {
        "name": "Aero Charging Hub 6-in-1 GaN 120W",
        "category": "Accessories",
        "price": 64.50,
        "original_price": 79.50,
        "rating": 4.7,
        "stock": 50,
        "badge": "Essential",
        "is_featured": 0,
        "image_url": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&auto=format&fit=crop&q=80",
        "description": "Fast charge laptops, phones, and tablets simultaneously with Gallium Nitride III architecture and active temperature control."
    }
]

CUSTOMERS = [
    ("Alex Rivera", "alex.rivera@example.com", "742 Evergreen Terrace, Springfield"),
    ("Sarah Chen", "sarah.chen@techmail.io", "101 California St, San Francisco, CA"),
    ("David Miller", "david.m@devstudio.com", "55 Market Street, Seattle, WA"),
    ("Emma Watson", "emma.w@designlab.org", "200 Fifth Ave, New York, NY"),
    ("Liam Johnson", "liam.j@futureworks.net", "88 Ocean Drive, Miami, FL")
]

def seed_data():
    init_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if data already seeded
    cursor.execute("SELECT COUNT(*) as cnt FROM products")
    if cursor.fetchone()['cnt'] > 0:
        print("Database already seeded. Skipping initial product insertion.")
        conn.close()
        return

    print("Seeding catalog products...")
    product_ids = []
    for item in PRODUCTS_SEED:
        cursor.execute('''
            INSERT INTO products (name, category, price, original_price, rating, stock, description, image_url, badge, is_featured)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (item['name'], item['category'], item['price'], item['original_price'], item['rating'], 
              item['stock'], item['description'], item['image_url'], item['badge'], item['is_featured']))
        product_ids.append((cursor.lastrowid, item['name'], item['price']))
        
    print("Seeding sample reviews...")
    sample_reviews = [
        ("Michael B.", 5, "Absolutely top tier build quality! Highly recommend to any tech enthusiast."),
        ("Jessica K.", 5, "Sleek aesthetic and performs exactly as advertised. Fast delivery!"),
        ("Ryan T.", 4, "Great product overall, battery life is super impressive.")
    ]
    for pid, _, _ in product_ids:
        for r_name, r_rate, r_comment in sample_reviews:
            cursor.execute('''
                INSERT INTO reviews (product_id, reviewer_name, rating, comment)
                VALUES (?, ?, ?, ?)
            ''', (pid, r_name, r_rate, r_comment))

    print("Seeding realistic order history for analytics dashboard...")
    for i in range(12):
        cust_name, cust_email, cust_addr = random.choice(CUSTOMERS)
        order_code = f"NEX-{uuid.uuid4().hex[:8].upper()}"
        
        # Pick 1-3 products
        items_count = random.randint(1, 3)
        selected_items = random.sample(product_ids, items_count)
        
        total_amt = 0
        order_items_data = []
        for p_id, p_name, p_price in selected_items:
            qty = random.randint(1, 2)
            total_amt += p_price * qty
            order_items_data.append((p_id, p_name, p_price, qty))
            
        discount = 10.00 if total_amt > 150 else 0.0
        final_total = max(1.0, total_amt - discount)
        
        cursor.execute('''
            INSERT INTO orders (order_code, customer_name, customer_email, shipping_address, total_amount, discount_amount, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (order_code, cust_name, cust_email, cust_addr, round(final_total, 2), discount, random.choice(['Completed', 'Processing', 'Shipped'])))
        
        order_id = cursor.lastrowid
        for p_id, p_name, p_price, qty in order_items_data:
            cursor.execute('''
                INSERT INTO order_items (order_id, product_id, product_name, price, quantity)
                VALUES (?, ?, ?, ?, ?)
            ''', (order_id, p_id, p_name, p_price, qty))
            
    conn.commit()
    conn.close()
    print("Database seeding completed successfully!")

if __name__ == '__main__':
    seed_data()
