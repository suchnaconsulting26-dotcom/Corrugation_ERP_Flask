from flask import Flask, request, jsonify, send_from_directory, send_file
from flask_cors import CORS
from models import db, Product, Inventory, Supplier, Purchase, PurchaseItem, Customer, Sale, SaleItem
from config import config
from datetime import datetime, timedelta
from sqlalchemy import func, extract
import os
import csv
from io import StringIO
from openpyxl import Workbook

app = Flask(__name__)
app.config.from_object(config['development'])

# Enable CORS for all routes
CORS(app)

# Initialize database
db.init_app(app)

# Serve static files
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def static_files(path):
    return send_from_directory('.', path)

# Products API
@app.route('/api/products', methods=['GET'])
def get_products():
    try:
        products = Product.query.all()
        return jsonify([product.to_dict() for product in products])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/products', methods=['POST'])
def create_product():
    try:
        data = request.get_json()
        product = Product(
            sku=data['sku'],
            name=data['name'],
            box_style=data['box_style'],
            dimensions=data['dimensions'],
            flute=data['flute'],
            gsm=data['gsm'],
            color=data['color'],
            unit_price=data['unit_price'],
            stock=data.get('stock', 0)
        )
        db.session.add(product)
        db.session.commit()
        return jsonify(product.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/products/<int:id>', methods=['PUT'])
def update_product(id):
    try:
        product = Product.query.get_or_404(id)
        data = request.get_json()
        for key, value in data.items():
            if hasattr(product, key):
                setattr(product, key, value)
        db.session.commit()
        return jsonify(product.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/products/<int:id>', methods=['DELETE'])
def delete_product(id):
    try:
        product = Product.query.get_or_404(id)
        db.session.delete(product)
        db.session.commit()
        return jsonify({'message': 'Product deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Inventory API
@app.route('/api/inventory', methods=['GET'])
def get_inventory():
    try:
        inventory = Inventory.query.all()
        return jsonify([item.to_dict() for item in inventory])
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/inventory/<int:id>', methods=['GET'])
def get_inventory_item(id):
    try:
        item = Inventory.query.get_or_404(id)
        return jsonify(item.to_dict())
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/inventory', methods=['POST'])
def create_inventory():
    try:
        data = request.get_json()
        item = Inventory(
            date=datetime.strptime(data['date'], '%Y-%m-%d').date(),
            product_type=data['product_type'],
            reel_no=data['reel_no'],
            size=data['size'],
            bf=data['bf'],
            gsm=data['gsm'],
            weight=float(data.get('weight', 0)),
            stock=data['stock'],
            total_value=data['total_value']
        )
        # Set status based on stock level
        item.status = 'In Stock' if float(data['stock']) > 50 else 'Low Stock'
        db.session.add(item)
        db.session.commit()
        return jsonify(item.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/inventory/<int:id>', methods=['PUT'])
def update_inventory(id):
    try:
        item = Inventory.query.get_or_404(id)
        if not item:
            return jsonify({'error': 'Item not found'}), 404

        data = request.get_json()
        # Exclude fields that should not be updated
        excluded_fields = {'id', 'created_at', 'updated_at'}
        for key, value in data.items():
            if key in excluded_fields:
                continue
            if key == 'date':
                value = datetime.strptime(value, '%Y-%m-%d').date()
            if key == 'weight':
                value = float(value) if value else 0
            if hasattr(item, key):
                setattr(item, key, value)

        # Update status based on stock level
        item.status = 'In Stock' if float(data.get('stock', 0)) > 50 else 'Low Stock'

        db.session.commit()
        return jsonify(item.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/inventory/<int:id>', methods=['DELETE'])
def delete_inventory(id):
    try:
        item = Inventory.query.get_or_404(id)
        db.session.delete(item)
        db.session.commit()
        return jsonify({'message': 'Inventory item deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Suppliers API

@app.route('/api/inventory/export', methods=['GET'])
def export_inventory():
    try:
        # Get filter parameters
        category = request.args.get('category', '')
        format_type = request.args.get('format', 'csv')  # csv or excel

        # Build query based on category filter
        query = Inventory.query
        if category and category != 'All Categories':
            query = query.filter(Inventory.product_type == category)

        inventory = query.all()

        if format_type == 'excel':
            # Create Excel workbook
            wb = Workbook()
            ws = wb.active
            ws.title = 'Inventory_' + (category or 'All')

            # Add headers
            headers = ['Date', 'Product Type', 'Reel No', 'Size', 'BF', 'GSM', 'Weight (g)', 'Stock', 'Status', 'Total Value']
            for col_num, header in enumerate(headers, 1):
                ws.cell(row=1, column=col_num, value=header)

            # Add data
            for row_num, item in enumerate(inventory, 2):
                ws.cell(row=row_num, column=1, value=item.date.isoformat())
                ws.cell(row=row_num, column=2, value=item.product_type)
                ws.cell(row=row_num, column=3, value=item.reel_no)
                ws.cell(row=row_num, column=4, value=item.size)
                ws.cell(row=row_num, column=5, value=item.bf)
                ws.cell(row=row_num, column=6, value=item.gsm)
                ws.cell(row=row_num, column=7, value=item.weight or 0)
                ws.cell(row=row_num, column=8, value=item.stock)
                ws.cell(row=row_num, column=9, value=item.status)
                ws.cell(row=row_num, column=10, value=item.total_value)

            # Save to BytesIO
            from io import BytesIO
            output = BytesIO()
            wb.save(output)
            output.seek(0)

            filename = 'inventory_' + (category.lower() if category else 'all') + '_' + datetime.now().strftime('%Y%m%d') + '.xlsx'
            return send_file(
                output,
                mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                as_attachment=True,
                download_name=filename
            )

        else:  # CSV format
            # Create CSV
            output = StringIO()
            writer = csv.writer(output)

            # Add headers
            writer.writerow(['Date', 'Product Type', 'Reel No', 'Size', 'BF', 'GSM', 'Weight (g)', 'Stock', 'Status', 'Total Value'])

            # Add data
            for item in inventory:
                writer.writerow([
                    item.date.isoformat(),
                    item.product_type,
                    item.reel_no,
                    item.size,
                    item.bf,
                    item.gsm,
                    item.weight or 0,
                    item.stock,
                    item.status,
                    item.total_value
                ])

            output.seek(0)
            csv_data = output.getvalue()
            from io import BytesIO
            bytes_output = BytesIO(csv_data.encode('utf-8'))
            filename = 'inventory_' + (category.lower() if category else 'all') + '_' + datetime.now().strftime('%Y%m%d') + '.csv'
            return send_file(
                bytes_output,
                mimetype='text/csv',
                as_attachment=True,
                download_name=filename
            )

    except Exception as e:
        return jsonify({'error': str(e)}), 500
@app.route('/api/suppliers', methods=['GET'])
def get_suppliers():
    try:
        suppliers = Supplier.query.all()
        return jsonify([supplier.to_dict() for supplier in suppliers])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/suppliers', methods=['POST'])
def create_supplier():
    try:
        data = request.get_json()
        supplier = Supplier(
            name=data['name'],
            contact_person=data.get('contact_person'),
            phone=data.get('phone'),
            email=data.get('email'),
            address=data.get('address')
        )
        db.session.add(supplier)
        db.session.commit()
        return jsonify(supplier.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Customers API
@app.route('/api/customers', methods=['GET'])
def get_customers():
    try:
        customers = Customer.query.all()
        return jsonify([customer.to_dict() for customer in customers])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/customers', methods=['POST'])
def create_customer():
    try:
        data = request.get_json()
        customer = Customer(
            name=data['name'],
            contact_person=data.get('contact_person'),
            phone=data.get('phone'),
            email=data.get('email'),
            address=data.get('address'),
            gst_number=data.get('gst_number')
        )
        db.session.add(customer)
        db.session.commit()
        return jsonify(customer.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Purchases API
@app.route('/api/purchases', methods=['GET'])
def get_purchases():
    try:
        purchases = Purchase.query.all()
        return jsonify([purchase.to_dict() for purchase in purchases])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/purchases', methods=['POST'])
def create_purchase():
    try:
        data = request.get_json()
        purchase = Purchase(
            po_number=data['po_number'],
            supplier_id=data['supplier_id'],
            date=datetime.strptime(data['date'], '%Y-%m-%d').date(),
            delivery_date=datetime.strptime(data['delivery_date'], '%Y-%m-%d').date() if data.get('delivery_date') else None,
            amount=data['amount'],
            status=data.get('status', 'Pending'),
            notes=data.get('notes')
        )
        db.session.add(purchase)
        db.session.commit()

        # Add purchase items if provided
        if 'items' in data:
            for item_data in data['items']:
                item = PurchaseItem(
                    purchase_id=purchase.id,
                    product_name=item_data['product_name'],
                    quantity=item_data['quantity'],
                    unit_price=item_data['unit_price'],
                    total=item_data['total']
                )
                db.session.add(item)
            db.session.commit()

        return jsonify(purchase.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Sales API
@app.route('/api/sales', methods=['GET'])
def get_sales():
    try:
        sales = Sale.query.all()
        return jsonify([sale.to_dict() for sale in sales])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/sales', methods=['POST'])
def create_sale():
    try:
        data = request.get_json()
        subtotal = data['subtotal']
        gst_rate = data.get('gst_rate', 18.0)
        gst_amount = (subtotal * gst_rate) / 100
        total = subtotal + gst_amount

        sale = Sale(
            so_number=data['so_number'],
            customer_id=data['customer_id'],
            date=datetime.strptime(data['date'], '%Y-%m-%d').date(),
            delivery_date=datetime.strptime(data['delivery_date'], '%Y-%m-%d').date() if data.get('delivery_date') else None,
            subtotal=subtotal,
            gst_rate=gst_rate,
            gst_amount=gst_amount,
            total=total,
            status=data.get('status', 'Processing'),
            notes=data.get('notes')
        )
        db.session.add(sale)
        db.session.commit()

        # Add sale items if provided
        if 'items' in data:
            for item_data in data['items']:
                item = SaleItem(
                    sale_id=sale.id,
                    product_name=item_data['product_name'],
                    quantity=item_data['quantity'],
                    unit_price=item_data['unit_price'],
                    total=item_data['total']
                )
                db.session.add(item)
            db.session.commit()

        return jsonify(sale.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Dashboard API
@app.route('/api/dashboard', methods=['GET'])
def get_dashboard_data():
    try:
        # Total inventory value
        total_inventory_value = db.session.query(func.sum(Inventory.total_value)).scalar() or 0

        # Low stock count (assuming low stock is < 10)
        low_stock_count = Inventory.query.filter(Inventory.stock < 10).count()

        # Monthly sales (current month)
        current_month = datetime.utcnow().month
        current_year = datetime.utcnow().year
        monthly_sales = db.session.query(func.sum(Sale.total)).filter(
            extract('month', Sale.date) == current_month,
            extract('year', Sale.date) == current_year
        ).scalar() or 0

        # Active orders (processing + pending purchases)
        active_orders = Purchase.query.filter(Purchase.status.in_(['Pending', 'Partial'])).count() + \
                       Sale.query.filter(Sale.status.in_(['Processing', 'Shipped'])).count()

        return jsonify({
            'total_inventory_value': round(total_inventory_value, 2),
            'low_stock_count': low_stock_count,
            'monthly_sales': round(monthly_sales, 2),
            'active_orders': active_orders
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Reports API
@app.route('/api/reports', methods=['GET'])
def get_reports():
    try:
        # Sales analytics
        total_sales = db.session.query(func.sum(Sale.total)).scalar() or 0
        completed_orders = Sale.query.filter(Sale.status == 'Delivered').count()
        avg_order_value = total_sales / completed_orders if completed_orders > 0 else 0

        # Top customer
        top_customer_query = db.session.query(
            Customer.name,
            func.sum(Sale.total).label('total_sales')
        ).join(Sale).group_by(Customer.id).order_by(func.sum(Sale.total).desc()).first()

        top_customer = top_customer_query[0] if top_customer_query else '-'

        # Inventory analysis
        total_inventory_value = db.session.query(func.sum(Inventory.total_value)).scalar() or 0
        total_products = Product.query.count()
        stock_turns = 0  # Would need more complex calculation
        dead_stock = 0  # Would need more complex calculation

        # Purchase summary
        total_purchase_value = db.session.query(func.sum(Purchase.amount)).scalar() or 0
        total_purchase_orders = Purchase.query.count()

        top_supplier_query = db.session.query(
            Supplier.name,
            func.sum(Purchase.amount).label('total_purchases')
        ).join(Purchase).group_by(Supplier.id).order_by(func.sum(Purchase.amount).desc()).first()

        top_supplier = top_supplier_query[0] if top_supplier_query else '-'
        pending_deliveries = Purchase.query.filter(Purchase.status != 'Received').count()

        # Profit analysis
        total_sales = db.session.query(func.sum(Sale.total)).scalar() or 0
        total_purchases = db.session.query(func.sum(Purchase.amount)).scalar() or 0
        gross_profit = total_sales - total_purchases
        profit_margin = (gross_profit / total_sales * 100) if total_sales > 0 else 0
        cogs = total_purchases  # Simplified
        operating_ratio = (cogs / total_sales * 100) if total_sales > 0 else 0

        return jsonify({
            'sales_analytics': {
                'total_sales_value': round(total_sales, 2),
                'completed_orders': completed_orders,
                'avg_order_value': round(avg_order_value, 2),
                'top_customer': top_customer
            },
            'inventory_analysis': {
                'inventory_value': round(total_inventory_value, 2),
                'total_products': total_products,
                'stock_turns': stock_turns,
                'dead_stock': round(dead_stock, 2)
            },
            'purchase_summary': {
                'total_purchase_value': round(total_purchase_value, 2),
                'total_purchase_orders': total_purchase_orders,
                'top_supplier': top_supplier,
                'pending_deliveries': pending_deliveries
            },
            'profit_analysis': {
                'gross_profit': round(gross_profit, 2),
                'profit_margin': round(profit_margin, 2),
                'cogs': round(cogs, 2),
                'operating_ratio': round(operating_ratio, 2)
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, host='0.0.0.0', port=5000)
