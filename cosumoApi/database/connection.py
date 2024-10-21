from flask_mysqldb import MySQL
import os
from dotenv import load_dotenv

# Cargar las variables de entorno
load_dotenv()

def init_db(app):
    app.config['MYSQL_HOST'] = os.getenv('DB_HOST')
    app.config['MYSQL_USER'] = os.getenv('DB_USER')
    app.config['MYSQL_PASSWORD'] = os.getenv('DB_PASSWORD')
    app.config['MYSQL_DB'] = os.getenv('DB_NAME')
    
    mysql = MySQL(app)
    return mysql
