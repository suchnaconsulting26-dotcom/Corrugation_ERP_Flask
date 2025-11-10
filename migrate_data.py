from flask import Flask
from models import db, Product, Inventory, Supplier, Purchase, PurchaseItem, Customer, Sale, SaleItem
from config import config
import os

# Temporarily set to SQLite to read data
os.environ['DATABASE_URL'] = 'sqlite:///instance/corrugation_erp.db'

app_sqlite = Flask(__name__)
app_sqlite.config.from_object(config['development'])
app_sqlite.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///instance/corrugation_erp.db'
db.init_app(app_sqlite)

# Now set to MySQL for writing
os.environ['DATABASE_URL'] = 'mysql+pymysql://root:12345@localhost/corrugation_erp'

app_mysql = Flask(__name__)
app_mysql.config.from_object(config['development'])
app_mysql.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:12345@localhost/corrugation_erp'
db.init_app(app_mysql)

def migrate_data():
    with app_sqlite.app_context():
        # Read data from SQLite
        products = Product.query.all()
        inventories = Inventory.query.all()
        suppliers = Supplier.query.all()
        purchases = Purchase.query.all()
        purchase_items = PurchaseItem.query.all()
        customers = Customer.query.all()
        sales = Sale.query.all()
        sale_items = SaleItem.query.all()

    with app_mysql.app_context():
        # Create tables if not exist
        db.create_all()

        # Insert data into MySQL
        for product in products:
            db.session.add(Product(
                sku=product.sku,
                name=product.name,
                box_style=product.box_style,
                dimensions=product.dimensions,
                flute=product.flute,
                gsm=product.gsm,
                color=product.color,
                unit_price=product.unit_price,
                stock=product.stock,
                status=product.status,
                created_at=product.created_at,
                updated_at=product.updated_at
            ))

        for inventory in inventories:
            db.session.add(Inventory(
                date=inventory.date,
                product_type=inventory.product_type,
                reel_no=inventory.reel_no,
                size=inventory.size,
                bf=inventory.bf,
                gsm=inventory.gsm,
                weight=inventory.weight,
                stock=inventory.stock,
                status=inventory.status,
                total_value=inventory.total_value,
                created_at=inventory.created_at,
                updated_at=inventory.updated_at
            ))

        for supplier in suppliers:
            db.session.add(Supplier(
                name=supplier.name,
                contact_person=supplier.contact_person,
                phone=supplier.phone,
                email=supplier.email,
                address=supplier.address,
                created_at=supplier.created_at,
                updated_at=supplier.updated_at
            ))

        for purchase in purchases:
            db.session.add(Purchase(
                po_number=purchase.po_number,
                supplier_id=purchase.supplier_id,
                date=purchase.date,
                delivery_date=purchase.delivery_date,
                amount=purchase.amount,
                status=purchase.status,
                notes=purchase.notes,
                created_at=purchase.created_at,
                updated_at=purchase.updated_at
            ))

        for item in purchase_items:
            db.session.add(PurchaseItem(
                purchase_id=item.purchase_id,
                product_name=item.product_name,
                quantity=item.quantity,
                unit_price=item.unit_price,
                total=item.total
            ))

        for customer in customers:
            db.session.add(Customer(
                name=customer.name,
                contact_person=customer.contact_person,
                phone=customer.phone,
                email=customer.email,
                address=customer.address,
                gst_number=customer.gst_number,
                created_at=customer.created_at,
                updated_at=customer.updated_at
            ))

        for sale in sales:
            db.session.add(Sale(
                so_number=sale.so_number,
                customer_id=sale.customer_id,
                date=sale.date,
                delivery_date=sale.delivery_date,
                subtotal=sale.subtotal,
                gst_rate=sale.gst_rate,
                gst_amount=sale.gst_amount,
                total=sale.total,
                status=sale.status,
                notes=sale.notes,
                created_at=sale.created_at,
                updated_at=sale.updated_at
            ))

        for item in sale_items:
            db.session.add(SaleItem(
                sale_id=item.sale_id,
                product_name=item.product_name,
                quantity=item.quantity,
                unit_price=item.unit_price,
                total=item.total
            ))

        db.session.commit()
        print("Data migration completed successfully.")

if __name__ == '__main__':
    migrate_data()
