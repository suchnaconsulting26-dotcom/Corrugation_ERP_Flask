from flask import Flask
from models import db
from config import config

app = Flask(__name__)
app.config.from_object(config['development'])
db.init_app(app)

with app.app_context():
    db.drop_all()
    db.create_all()
    print('Tables recreated successfully')
