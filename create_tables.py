from flask import Flask
from models import db, Product, Inventory, Supplier, Purchase, PurchaseItem, Customer, Sale, SaleItem
from config import config

app = Flask(__name__)
app.config.from_object(config['development'])
db.init_app(app)

with app.app_context():
    db.create_all()
    print('Tables created successfully')
