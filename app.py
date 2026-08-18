import os
import uuid
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

from database import (
    init_db, fetch_products, get_product_by_id, add_product,
    update_product, delete_product, create_order, get_order_by_code,
    fetch_orders, get_analytics_metrics
)
from seed_data import seed_data

app = Flask(__name__, static_folder='static', static_url_path='/static')
CORS(app)

# Ensure database is initialized & seeded on app start
with app.app_context():
    seed_data()

# Serve Frontend SPA & Static Files
@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

@app.route('/css/<path:filename>')
def serve_css(filename):
    return send_from_directory('static/css', filename)

@app.route('/js/<path:filename>')
def serve_js(filename):
    return send_from_directory('static/js', filename)

# API Endpoints

@app.route('/api/products', methods=['GET'])
def get_products():
    category = request.args.get('category', 'All')
    search_query = request.args.get('q', '')
    sort_by = request.args.get('sort_by', '')
    min_price = request.args.get('min_price')
    max_price = request.args.get('max_price')
    
    products = fetch_products(
        category=category,
        search_query=search_query,
        sort_by=sort_by,
        min_price=min_price,
        max_price=max_price
    )
    return jsonify({'success': True, 'count': len(products), 'data': products})

@app.route('/api/products/<int:product_id>', methods=['GET'])
def get_single_product(product_id):
    product = get_product_by_id(product_id)
    if not product:
        return jsonify({'success': False, 'error': 'Product not found'}), 404
    return jsonify({'success': True, 'data': product})

@app.route('/api/products', methods=['POST'])
def create_new_product():
    data = request.get_json()
    if not data or not data.get('name') or not data.get('price') or not data.get('category'):
        return jsonify({'success': False, 'error': 'Missing required fields (name, price, category)'}), 400
        
    try:
        new_prod = add_product(
            name=data['name'],
            category=data['category'],
            price=data['price'],
            original_price=data.get('original_price'),
            stock=data.get('stock', 50),
            description=data.get('description', ''),
            image_url=data.get('image_url', 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600&auto=format&fit=crop&q=80'),
            badge=data.get('badge'),
            is_featured=1 if data.get('is_featured') else 0
        )
        return jsonify({'success': True, 'message': 'Product created successfully', 'data': new_prod}), 201
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/products/<int:product_id>', methods=['PUT'])
def edit_product(product_id):
    data = request.get_json()
    existing = get_product_by_id(product_id)
    if not existing:
        return jsonify({'success': False, 'error': 'Product not found'}), 404
        
    try:
        updated = update_product(product_id, data)
        return jsonify({'success': True, 'message': 'Product updated successfully', 'data': updated})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/products/<int:product_id>', methods=['DELETE'])
def remove_product(product_id):
    existing = get_product_by_id(product_id)
    if not existing:
        return jsonify({'success': False, 'error': 'Product not found'}), 404
        
    delete_product(product_id)
    return jsonify({'success': True, 'message': f"Product #{product_id} deleted successfully"})

@app.route('/api/orders', methods=['POST'])
def submit_order():
    data = request.get_json()
    if not data or not data.get('customer_name') or not data.get('customer_email') or not data.get('items'):
        return jsonify({'success': False, 'error': 'Invalid checkout payload'}), 400
        
    items = data.get('items', [])
    if len(items) == 0:
        return jsonify({'success': False, 'error': 'Cart is empty'}), 400
        
    order_code = f"NEX-{uuid.uuid4().hex[:8].upper()}"
    customer_name = data['customer_name']
    customer_email = data['customer_email']
    shipping_address = data.get('shipping_address', 'Digital Delivery')
    discount_amount = float(data.get('discount_amount', 0.0))
    
    # Calculate subtotal & validate items
    subtotal = 0.0
    validated_items = []
    for item in items:
        p_id = item['product_id']
        prod = get_product_by_id(p_id)
        if not prod:
            return jsonify({'success': False, 'error': f"Product ID {p_id} not found"}), 400
        if prod['stock'] < item['quantity']:
            return jsonify({'success': False, 'error': f"Insufficient stock for '{prod['name']}'. Available: {prod['stock']}"}), 400
            
        subtotal += prod['price'] * item['quantity']
        validated_items.append({
            'product_id': prod['id'],
            'product_name': prod['name'],
            'price': prod['price'],
            'quantity': item['quantity']
        })
        
    total_amount = max(0.0, subtotal - discount_amount)
    
    try:
        new_order = create_order(
            order_code=order_code,
            customer_name=customer_name,
            customer_email=customer_email,
            shipping_address=shipping_address,
            total_amount=total_amount,
            discount_amount=discount_amount,
            items=validated_items
        )
        return jsonify({'success': True, 'message': 'Order placed successfully', 'data': new_order}), 201
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/orders', methods=['GET'])
def get_all_orders():
    orders = fetch_orders(limit=30)
    return jsonify({'success': True, 'count': len(orders), 'data': orders})

@app.route('/api/orders/<order_code>', methods=['GET'])
def get_single_order(order_code):
    order = get_order_by_code(order_code)
    if not order:
        return jsonify({'success': False, 'error': 'Order invoice not found'}), 404
    return jsonify({'success': True, 'data': order})

@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    metrics = get_analytics_metrics()
    return jsonify({'success': True, 'data': metrics})

@app.route('/api/categories', methods=['GET'])
def get_categories():
    products = fetch_products()
    categories = {}
    for p in products:
        cat = p['category']
        categories[cat] = categories.get(cat, 0) + 1
        
    category_list = [{'name': cat, 'count': count} for cat, count in categories.items()]
    return jsonify({'success': True, 'data': category_list})

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'online', 'service': 'Nexus Full-Stack Engine', 'version': '1.0.0'})

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5050))
    print(f"\n[NEXUS] Full-Stack Server starting on http://127.0.0.1:{port}\n")
    app.run(host='0.0.0.0', port=port, debug=False, use_reloader=False)
