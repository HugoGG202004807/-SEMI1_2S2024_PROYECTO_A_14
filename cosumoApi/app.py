import os
import time
from pathlib import Path

import mysql.connector
import requests

try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent / ".env")
except ImportError:
    pass

required_vars = ('DB_USER', 'DB_HOST', 'DB_NAME', 'POKEMONTCG_API_KEY')
missing_vars = [var for var in required_vars if not os.getenv(var)]
if os.getenv('DB_PASSWORD') is None:
    missing_vars.append('DB_PASSWORD')

if missing_vars:
    raise RuntimeError(
        f"Faltan variables de entorno en cosumoApi/.env: {', '.join(missing_vars)}. "
        "Copia cosumoApi/.env.example a cosumoApi/.env y complétalo."
    )

# Configuración de conexión a la base de datos MySQL
db_config = {
    'user': os.getenv('DB_USER'),
    'password': os.getenv('DB_PASSWORD'),
    'host': os.getenv('DB_HOST'),
    'database': os.getenv('DB_NAME'),
    'port': int(os.getenv('DB_PORT', '3306'))
}

# Configuración de la API
API_KEY = os.getenv('POKEMONTCG_API_KEY')
URL = "https://api.pokemontcg.io/v2/cards"

# Crear carpeta 'uploads' si no existe
if not os.path.exists('uploads'):
    os.makedirs('uploads')

# Conectar a la base de datos
conn = mysql.connector.connect(**db_config)
cursor = conn.cursor()

# Función para descargar la imagen
def descargar_imagen(url, card_id, image_type):
    try:
        response = requests.get(url)
        if response.status_code == 200:
            # Guardar la imagen en la carpeta 'uploads'
            image_path = f'uploads/{card_id}_{image_type}.jpg'  # Cambiar extensión si es necesario
            with open(image_path, 'wb') as f:
                f.write(response.content)
            return image_path
        else:
            print(f"Error al descargar la imagen {url}: {response.status_code}")
            return None
    except Exception as e:
        print(f"Excepción al descargar la imagen {url}: {e}")
        return None

# Función para insertar una carta en la base de datos MySQL
def insertar_carta(carta):
    try:
        # Insertar carta en la tabla 'cards'
        cursor.execute("""
        INSERT IGNORE INTO cards (id, name, set_name, rarity, hp, retreat_cost)
        VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            carta["id"],
            carta["name"],
            carta["set"]["name"],
            carta.get("rarity", ""),
            carta.get("hp", None),
            carta.get("convertedRetreatCost", None)
        ))

        # Insertar los tipos de carta en 'card_types'
        for tipo in carta.get("types", []):
            cursor.execute("""
            INSERT INTO card_types (card_id, type) VALUES (%s, %s)
            """, (carta["id"], tipo))

        # Insertar ataques en 'attacks'
        for ataque in carta.get("attacks", []):
            cursor.execute("""
            INSERT INTO attacks (card_id, name, converted_cost, damage, text)
            VALUES (%s, %s, %s, %s, %s)
            """, (
                carta["id"],
                ataque["name"],
                ataque["convertedEnergyCost"],
                ataque["damage"],
                ataque.get("text", "")
            ))

        # Insertar las debilidades en 'weaknesses'
        for debilidad in carta.get("weaknesses", []):
            cursor.execute("""
            INSERT INTO weaknesses (card_id, type, multiplier) 
            VALUES (%s, %s, %s)
            """, (
                carta["id"],
                debilidad["type"],
                debilidad["value"]
            ))

        # Insertar las resistencias en 'resistances'
        for resistencia in carta.get("resistances", []):
            cursor.execute("""
            INSERT INTO resistances (card_id, type, value)
            VALUES (%s, %s, %s)
            """, (
                carta["id"],
                resistencia["type"],
                resistencia["value"]
            ))

        # Descargar las imágenes y almacenar la ruta en 'card_images'
        for tipo_imagen, url in carta["images"].items():
            image_path = descargar_imagen(url, carta["id"], tipo_imagen)
            if image_path:
                cursor.execute("""
                INSERT INTO card_images (card_id, image_type, url) 
                VALUES (%s, %s, %s)
                """, (carta["id"], tipo_imagen, image_path))

        # Insertar precios en 'prices'
        if "prices" in carta.get("tcgplayer", {}):
            precios = carta["tcgplayer"]["prices"].get("holofoil", {})
            cursor.execute("""
            INSERT INTO prices (card_id, market_price, updated_at)
            VALUES (%s, %s, %s)
            """, (
                carta["id"],
                precios.get("market", None),
                carta["tcgplayer"].get("updatedAt", None)
            ))

        conn.commit()

    except mysql.connector.Error as e:
        print(f"Error al insertar carta {carta['id']}: {e}")

# Función para obtener cartas paginadas desde la API
def obtener_cartas():
    headers = {"X-Api-Key": API_KEY}
    page = 1  # Comienza desde la primera página
    page_size = 250  # Tamaño máximo permitido por la API

    while True:
        params = {"page": page, "pageSize": page_size}
        response = requests.get(URL, headers=headers, params=params)

        if response.status_code == 200:
            data = response.json()["data"]
            if not data:
                print("No hay más cartas para procesar.")
                break

            print(f"Procesando página {page}, {len(data)} cartas encontradas.")

            # Insertar cada carta en la base de datos
            for carta in data:
                insertar_carta(carta)

            page += 1  # Avanzar a la siguiente página
            time.sleep(1)  # Evitar exceder el límite de peticiones

        else:
            print(f"Error {response.status_code}: {response.text}")
            break

# Ejecutar la extracción de cartas
obtener_cartas()

# Cerrar la conexión a la base de datos
cursor.close()
conn.close()
