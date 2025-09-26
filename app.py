from flask import Flask, render_template, request, jsonify, send_file, session
import random
import os
import json
from datetime import datetime
import tempfile
import warnings

# Suppress Flask development server warning
warnings.filterwarnings("ignore", message="This is a development server")

app = Flask(__name__)
app.secret_key = 'billing_software_secret_key'

class BillingSoftware:
    def __init__(self):
        # Product categories and data
        self.categories = ["Clothing", "LifeStyle", "Mobiles"]
        
        # Clothing subcategories
        self.subcatclothing = ["Pent", "T-Shirt", "Shirt"]
        self.pent = ["Levis", "Mufti", "Spykar"]
        self.price_pent = {"Levis": 5000, "Mufti": 7000, "Spykar": 8000}
        
        self.t_shirt = ['Polo', 'Roadster', 'Jack&Jones']
        self.price_tshirt = {"Polo": 1500, "Roadster": 1800, "Jack&Jones": 1700}
        
        self.shirt = ['Peter England', 'Louis Phillipe', 'Park Avenue']
        self.price_shirt = {"Peter England": 2100, "Louis Phillipe": 2700, "Park Avenue": 1740}
        
        # Lifestyle subcategories
        self.subcatlifestyle = ['Bath soap', 'Face Cream', 'Hair Oil']
        self.bath_soap = ['LifeBuy', 'Lux', 'Santoor', 'Pearl']
        self.price_bath_soap = {"LifeBuy": 20, "Lux": 20, "Santoor": 20, "Pearl": 30}
        
        self.face_cream = ['Fair&Lovely', 'Ponds', 'Olay', 'Garnier']
        self.price_face_cream = {"Fair&Lovely": 20, "Ponds": 20, "Olay": 20, "Garnier": 30}
        
        self.hair_oil = ['Dabar', 'Jashmin', 'Bajaj']
        self.price_hair_oil = {"Dabar": 25, "Jashmin": 22, "Bajaj": 30}
        
        # Mobile subcategories
        self.subcatmobile = ['I-Phone', 'Samsung', 'Xiome', 'RealMe', 'One+']
        self.iphone = ['Iphone_14', 'Iphone_15', 'Iphone_16']
        self.price_iphone = {"Iphone_14": 75000, "Iphone_15": 80000, "Iphone_16": 90000}
        
        self.samsung = ['Samsung S21', 'Samsung F14', 'Samsung S25']
        self.price_samsung = {"Samsung S21": 35000, "Samsung F14": 15000, "Samsung S25": 95000}
        
        self.xiome = ['Redmi-11', 'Redmi-12', 'Redmi_Pro']
        self.price_xiome = {"Redmi-11": 25000, "Redmi-12": 22000, "Redmi_Pro": 30000}
        
        self.realme = ['Realme-12', 'Realme-13', 'Realme_Pro']
        self.price_realme = {"Realme-12": 35000, "Realme-13": 32000, "Realme_Pro": 45000}
        
        self.oneplus = ['OnePlus-1', 'OnePlus-2', 'OnePlus-3']
        self.price_oneplus = {"OnePlus-1": 15000, "OnePlus-2": 10000, "OnePlus-3": 14500}

    def get_subcategories(self, category):
        if category == "Clothing":
            return self.subcatclothing
        elif category == "LifeStyle":
            return self.subcatlifestyle
        elif category == "Mobiles":
            return self.subcatmobile
        return []

    def get_products(self, subcategory):
        product_map = {
            "Pent": self.pent,
            "T-Shirt": self.t_shirt,
            "Shirt": self.shirt,
            "Bath soap": self.bath_soap,
            "Face Cream": self.face_cream,
            "Hair Oil": self.hair_oil,
            "I-Phone": self.iphone,
            "Samsung": self.samsung,
            "Xiome": self.xiome,
            "RealMe": self.realme,
            "One+": self.oneplus
        }
        return product_map.get(subcategory, [])

    def get_price(self, product):
        price_maps = [
            self.price_pent, self.price_tshirt, self.price_shirt,
            self.price_bath_soap, self.price_face_cream, self.price_hair_oil,
            self.price_iphone, self.price_samsung, self.price_xiome,
            self.price_realme, self.price_oneplus
        ]
        
        for price_map in price_maps:
            if product in price_map:
                return price_map[product]
        return 0

billing_system = BillingSoftware()

@app.route('/')
def index():
    # Initialize session data
    if 'bill_no' not in session:
        session['bill_no'] = random.randint(1000, 9999)
    if 'cart' not in session:
        session['cart'] = []
    
    return render_template('index.html', 
                         categories=billing_system.categories,
                         bill_no=session['bill_no'])

@app.route('/get_subcategories', methods=['POST'])
def get_subcategories():
    category = request.json.get('category')
    subcategories = billing_system.get_subcategories(category)
    return jsonify(subcategories)

@app.route('/get_products', methods=['POST'])
def get_products():
    subcategory = request.json.get('subcategory')
    products = billing_system.get_products(subcategory)
    return jsonify(products)

@app.route('/get_price', methods=['POST'])
def get_price():
    product = request.json.get('product')
    price = billing_system.get_price(product)
    return jsonify({'price': price})

@app.route('/add_to_cart', methods=['POST'])
def add_to_cart():
    data = request.json
    product = data.get('product')
    price = data.get('price')
    qty = data.get('qty')
    
    if not product or not price or not qty:
        return jsonify({'success': False, 'message': 'Missing product information'})
    
    total_price = price * qty
    cart_item = {
        'product': product,
        'price': price,
        'qty': qty,
        'total': total_price
    }
    
    if 'cart' not in session:
        session['cart'] = []
    
    session['cart'].append(cart_item)
    session.modified = True
    
    return jsonify({'success': True, 'cart': session['cart']})

@app.route('/remove_from_cart', methods=['POST'])
def remove_from_cart():
    index = request.json.get('index')
    
    if 'cart' in session and 0 <= index < len(session['cart']):
        removed_item = session['cart'].pop(index)
        session.modified = True
        return jsonify({'success': True, 'cart': session['cart'], 'removed_item': removed_item})
    
    return jsonify({'success': False, 'message': 'Invalid item index'})

@app.route('/calculate_totals', methods=['GET'])
def calculate_totals():
    cart = session.get('cart', [])
    subtotal = sum(item['total'] for item in cart)
    tax = subtotal * 0.18  # 18% tax
    total = subtotal + tax
    
    return jsonify({
        'subtotal': subtotal,
        'tax': round(tax, 2),
        'total': round(total, 2)
    })

@app.route('/save_bill', methods=['POST'])
def save_bill():
    data = request.json
    cart = session.get('cart', [])
    
    if not cart:
        return jsonify({'success': False, 'message': 'No items in cart'})
    
    # Build bill content and save as .txt
    bill_content = generate_bill_content(data, cart)
    bill_dir = os.path.join(os.path.dirname(__file__), 'bill')
    if not os.path.exists(bill_dir):
        os.makedirs(bill_dir)
    bill_file = os.path.join(bill_dir, f"{session['bill_no']}.txt")
    with open(bill_file, 'w') as f:
        f.write(bill_content)
    
    return jsonify({'success': True, 'message': f'Bill {session["bill_no"]} saved successfully (txt)'})

@app.route('/search_bill', methods=['POST'])
def search_bill():
    bill_no = request.json.get('bill_no')
    bill_dir = os.path.join(os.path.dirname(__file__), 'bill')
    legacy_json = os.path.join(bill_dir, f"{bill_no}.json")
    txt_file = os.path.join(bill_dir, f"{bill_no}.txt")

    # Prefer txt (new format). Fallback to legacy json.
    if os.path.exists(txt_file):
        try:
            with open(txt_file, 'r') as f:
                content = f.read().splitlines()
            # Basic parse using known line structure produced by generate_bill_content
            bill_data = {
                'bill_no': bill_no,
                'customer_name': '',
                'customer_phone': '',
                'customer_email': '',
                'cart': [],
                'totals': {'subtotal': 0, 'tax': 0, 'total': 0}
            }
            # Extract customer lines
            for line in content:
                if line.startswith('Customer Name'):
                    bill_data['customer_name'] = line.split(':',1)[1].strip()
                elif line.startswith('Phone Number'):
                    bill_data['customer_phone'] = line.split(':',1)[1].strip()
                elif line.startswith('Email'):
                    bill_data['customer_email'] = line.split(':',1)[1].strip()
            # Find product section index
            try:
                header_idx = content.index('Product        Qty   Price     Total')
                # Items after header until line of === that precedes Sub Total lines
                for i in range(header_idx + 2, len(content)):
                    line = content[i]
                    if line.startswith('Sub Total'):
                        # totals lines start here
                        try:
                            bill_data['totals']['subtotal'] = float(line.split('Rs.')[-1].strip())
                        except:
                            pass
                        # Tax
                        if i + 1 < len(content) and content[i+1].startswith('Tax'):
                            try:
                                bill_data['totals']['tax'] = float(content[i+1].split('Rs.')[-1].strip())
                            except:
                                pass
                        # Total amount two lines after tax or next line starting with TOTAL AMOUNT
                        for j in range(i, min(i+5, len(content))):
                            if content[j].startswith('TOTAL AMOUNT'):
                                try:
                                    bill_data['totals']['total'] = float(content[j].split('Rs.')[-1].strip())
                                except:
                                    pass
                                break
                        break
                    # Parse product line (prod, qty, price, total)
                    if line.strip().startswith('=') or not line.strip():
                        continue
                    # Expect format: name   qty Rs.price  Rs.total (aligned)
                    parts = line.split()
                    if len(parts) >= 4 and 'Rs.' in parts[-2] and 'Rs.' in parts[-1]:
                        # Last two elements have Rs.price Rs.total but due to formatting there might be colons
                        try:
                            prod_total_val = parts[-1].replace('Rs.', '')
                            prod_price_val = parts[-2].replace('Rs.', '')
                            qty_val = parts[-3]
                            product_name = ' '.join(parts[:-3])
                            bill_data['cart'].append({
                                'product': product_name,
                                'qty': int(qty_val),
                                'price': float(prod_price_val),
                                'total': float(prod_total_val)
                            })
                        except:
                            continue
            except ValueError:
                pass
            return jsonify({'success': True, 'bill_data': bill_data})
        except Exception as e:
            return jsonify({'success': False, 'message': f'Error parsing txt bill: {e}'})
    elif os.path.exists(legacy_json):
        with open(legacy_json, 'r') as f:
            bill_data = json.load(f)
        return jsonify({'success': True, 'bill_data': bill_data})
    else:
        return jsonify({'success': False, 'message': 'Bill not found'})

@app.route('/clear_session', methods=['POST'])
def clear_session():
    session['cart'] = []
    session['bill_no'] = random.randint(1000, 9999)
    session.modified = True
    return jsonify({'success': True, 'new_bill_no': session['bill_no']})

@app.route('/print_bill', methods=['POST'])
def print_bill():
    data = request.json
    cart = session.get('cart', [])
    
    if not cart:
        return jsonify({'success': False, 'message': 'No items in cart'})
    
    # Generate bill content
    bill_content = generate_bill_content(data, cart)
    
    # Create temporary file
    temp_file = tempfile.mktemp('.txt')
    with open(temp_file, 'w') as f:
        f.write(bill_content)
    
    return send_file(temp_file, as_attachment=True, download_name=f'bill_{session["bill_no"]}.txt')

@app.route('/exit_app', methods=['POST'])
def exit_app():
    # For a web app we cannot close browser via backend; just clear session
    session.clear()
    return jsonify({'success': True, 'message': 'Session cleared. You may now close the tab.'})

def generate_bill_content(data, cart):
    totals = data.get('totals', {})
    content = []
    content.append("      MEGA MALL BILLING SYSTEM")
    content.append("=" * 42)
    content.append(f"Bill Number     : {session['bill_no']}")
    content.append(f"Customer Name   : {data.get('customer_name', '')}")
    content.append(f"Phone Number    : {data.get('customer_phone', '')}")
    content.append(f"Email           : {data.get('customer_email', '')}")
    content.append(f"Date            : {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    content.append("=" * 42)
    content.append("Product        Qty   Price     Total")
    content.append("=" * 42)
    
    for item in cart:
        prod_name = item['product'][:12] if len(item['product']) > 12 else item['product']
        content.append(f"{prod_name:<12}   {item['qty']:<3} Rs.{item['price']:<6} Rs.{item['total']}")
    
    content.append("=" * 42)
    content.append(f"Sub Total       :          Rs. {totals.get('subtotal', 0)}")
    content.append(f"Tax (18%)       :          Rs. {totals.get('tax', 0)}")
    content.append("=" * 42)
    content.append(f"TOTAL AMOUNT    :          Rs. {totals.get('total', 0)}")
    content.append("=" * 42)
    content.append("")
    content.append("      Thank You For Shopping!")
    content.append("        Visit Again Soon!")
    content.append("")
    content.append("=" * 42)
    
    return "\n".join(content)

if __name__ == '__main__':
    import logging
    import webbrowser
    import threading
    import time
    
    # Suppress werkzeug logging
    log = logging.getLogger('werkzeug')
    log.setLevel(logging.ERROR)
    
    # Function to open browser after short delay
    def open_browser():
        time.sleep(1.5)  # Wait for server to start
        webbrowser.open('http://127.0.0.1:5000')
    
    # Start browser opening in background thread
    threading.Thread(target=open_browser, daemon=True).start()
    
    print("🚀 Starting Mega Mall Billing System...")
    print("📱 Server running at: http://127.0.0.1:5000")
    print("🌐 Network access at: http://10.208.17.43:5000")
    print("🔗 Opening in browser...")
    print("💡 Press Ctrl+C to stop the server")
    print("-" * 50)
    
    app.run(debug=False, host='0.0.0.0', port=5000)
