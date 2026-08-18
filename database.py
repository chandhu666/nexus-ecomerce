import sqlite3
import os
import json
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nexus_shop.db')

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Products Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL,
            original_price REAL,
            rating REAL DEFAULT 4.5,
            stock INTEGER DEFAULT 50,
            description TEXT,
            image_url TEXT,
            badge TEXT,
            is_featured INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Orders Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_code TEXT UNIQUE NOT NULL,
            customer_name TEXT NOT NULL,
            customer_email TEXT NOT NULL,
            shipping_address TEXT NOT NULL,
            total_amount REAL NOT NULL,
            discount_amount REAL DEFAULT 0.0,
            status TEXT DEFAULT 'Processing',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Order Items Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            product_name TEXT NOT NULL,
            price REAL NOT NULL,
            quantity INTEGER NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products (id)
        )
    ''')

    # Reviews Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            reviewer_name TEXT NOT NULL,
            rating INTEGER NOT NULL,
            comment TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
        )
    ''')

    # Analytics Events Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS analytics_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            payload TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    conn.commit()
    conn.close()

# Helper DB Functions

def fetch_products(category=None, search_query=None, sort_by=None, min_price=None, max_price=None):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    query = "SELECT * FROM products WHERE 1=1"
    params = []
    
    if category and category != 'All':
        query += " AND category = ?"
        params.append(category)
        
    if search_query:
        query += " AND (name LIKE ? OR description LIKE ? OR category LIKE ?)"
        term = f"%{search_query}%"
        params.extend([term, term, term])

    if min_price is not None:
        query += " AND price >= ?"
        params.append(float(min_price))

    if max_price is not None:
        query += " AND price <= ?"
        params.append(float(max_price))
        
    if sort_by == 'price-low':
        query += " ORDER BY price ASC"
    elif sort_by == 'price-high':
        query += " ORDER BY price DESC"
    elif sort_by == 'rating':
        query += " ORDER BY rating DESC"
    elif sort_by == 'newest':
        query += " ORDER BY created_at DESC"
    else:
        query += " ORDER BY is_featured DESC, id DESC"
        
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in rows]

def get_product_by_id(product_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = cursor.fetchone()
    
    if not row:
        conn.close()
        return None
        
    product = dict(row)
    
    # Fetch reviews for this product
    cursor.execute("SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC", (product_id,))
    reviews = [dict(r) for r in cursor.fetchall()]
    product['reviews'] = reviews
    
    conn.close()
    return product

def add_product(name, category, price, original_price=None, stock=50, description='', image_url='', badge=None, is_featured=0):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        INSERT INTO products (name, category, price, original_price, stock, description, image_url, badge, is_featured)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (name, category, float(price), float(original_price) if original_price else None, int(stock), description, image_url, badge, int(is_featured)))
    
    product_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return get_product_by_id(product_id)

def update_product(product_id, data):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    fields = []
    values = []
    
    allowed_fields = ['name', 'category', 'price', 'original_price', 'stock', 'description', 'image_url', 'badge', 'is_featured', 'rating']
    for field in allowed_fields:
        if field in data:
            fields.append(f"{field} = ?")
            values.append(data[field])
            
    if not fields:
        conn.close()
        return get_product_by_id(product_id)
        
    values.append(product_id)
    query = f"UPDATE products SET {', '.join(fields)} WHERE id = ?"
    cursor.execute(query, values)
    conn.commit()
    conn.close()
    return get_product_by_id(product_id)

def delete_product(product_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM products WHERE id = ?", (product_id,))
    conn.commit()
    conn.close()
    return True

def create_order(order_code, customer_name, customer_email, shipping_address, total_amount, discount_amount, items):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute('''
            INSERT INTO orders (order_code, customer_name, customer_email, shipping_address, total_amount, discount_amount)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (order_code, customer_name, customer_email, shipping_address, float(total_amount), float(discount_amount)))
        
        order_id = cursor.lastrowid
        
        for item in items:
            p_id = item['product_id']
            p_name = item['product_name']
            p_price = float(item['price'])
            p_qty = int(item['quantity'])
            
            cursor.execute('''
                INSERT INTO order_items (order_id, product_id, product_name, price, quantity)
                VALUES (?, ?, ?, ?, ?)
            ''', (order_id, p_id, p_name, p_price, p_qty))
            
            # Deduct stock
            cursor.execute('''
                UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?
            ''', (p_qty, p_id))
            
        # Log analytics event
        cursor.execute('''
            INSERT INTO analytics_events (event_type, payload)
            VALUES ('NEW_ORDER', ?)
        ''', (json.dumps({'order_code': order_code, 'amount': total_amount, 'item_count': len(items)}),))
        
        conn.commit()
        conn.close()
        return get_order_by_code(order_code)
    except Exception as e:
        conn.rollback()
        conn.close()
        raise e

def get_order_by_code(order_code):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders WHERE order_code = ?", (order_code,))
    row = cursor.fetchone()
    
    if not row:
        conn.close()
        return None
        
    order = dict(row)
    cursor.execute("SELECT * FROM order_items WHERE order_id = ?", (order['id'],))
    order['items'] = [dict(item) for item in cursor.fetchall()]
    conn.close()
    return order

def fetch_orders(limit=20):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders ORDER BY id DESC LIMIT ?", (limit,))
    orders = [dict(row) for row in cursor.fetchall()]
    
    for order in orders:
        cursor.execute("SELECT * FROM order_items WHERE order_id = ?", (order['id'],))
        order['items'] = [dict(item) for item in cursor.fetchall()]
        
    conn.close()
    return orders

def get_analytics_metrics():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Total Revenue
    cursor.execute("SELECT COALESCE(SUM(total_amount), 0) as total_revenue FROM orders")
    total_revenue = cursor.fetchone()['total_revenue']
    
    # Total Orders Count
    cursor.execute("SELECT COUNT(*) as total_orders FROM orders")
    total_orders = cursor.fetchone()['total_orders']
    
    # Total Products Count
    cursor.execute("SELECT COUNT(*) as total_products FROM products")
    total_products = cursor.fetchone()['total_products']

    # Total Items Sold
    cursor.execute("SELECT COALESCE(SUM(quantity), 0) as items_sold FROM order_items")
    items_sold = cursor.fetchone()['items_sold']

    # Revenue by Category
    cursor.execute('''
        SELECT p.category, COALESCE(SUM(oi.price * oi.quantity), 0) as category_revenue
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        GROUP BY p.category
    ''')
    category_revenue = [dict(r) for r in cursor.fetchall()]
    
    # Top 5 Best Selling Products
    cursor.execute('''
        SELECT oi.product_name, SUM(oi.quantity) as total_qty, SUM(oi.price * oi.quantity) as total_sales
        FROM order_items oi
        GROUP BY oi.product_id, oi.product_name
        ORDER BY total_qty DESC
        LIMIT 5
    ''')
    top_products = [dict(r) for r in cursor.fetchall()]
    
    # Category Distribution in Inventory
    cursor.execute('''
        SELECT category, COUNT(*) as count FROM products GROUP BY category
    ''')
    category_distribution = [dict(r) for r in cursor.fetchall()]
    
    conn.close()
    
    return {
        'total_revenue': round(total_revenue, 2),
        'total_orders': total_orders,
        'total_products': total_products,
        'items_sold': items_sold,
        'avg_order_value': round(total_revenue / total_orders, 2) if total_orders > 0 else 0,
        'category_revenue': category_revenue,
        'top_products': top_products,
        'category_distribution': category_distribution
    }
