import os
import requests
import mysql.connector
import time
from dotenv import load_dotenv

# Cargar variables de entorno desde .env
load_dotenv()

# Configuración de conexión a la base de datos MySQL
db_config = {
    'user': os.getenv('DB_USER'),
    'password': os.getenv('DB_PASSWORD'),
    'host': os.getenv('DB_HOST'),
    'database': os.getenv('DB_NAME'),
    'port': 3306
}

# Configuración de la API
API_KEY = "27044c4e-0023-4967-bcf5-2c22beb7751b"  # Reemplaza con tu API Key
URL = "https://api.pokemontcg.io/v2/cards"

# Crear carpeta 'uploads' si no existe
if not os.path.exists('uploads'):
    os.makedirs('uploads')

# Función para descargar la imagen
def descargar_imagen(url, card_id, image_type):
    try:
        response = requests.get(url)
        if response.status_code == 200:
            image_path = f'uploads/{card_id}_{image_type}.jpg'
            with open(image_path, 'wb') as f:
                f.write(response.content)
            print(f"Imagen descargada: {image_path}")
            return image_path
        else:
            print(f"Error al descargar la imagen {url}: {response.status_code}")
            return None
    except Exception as e:
        print(f"Excepción al descargar la imagen {url}: {e}")
        return None

# Función para insertar una carta en la base de datos
def insertar_carta(cursor, conn, carta):
    try:
        print(f"Insertando carta: {carta['id']} - {carta['name']}")
        cursor.execute("""
            INSERT IGNORE INTO cards (id, name, set_name, rarity, hp, retreat_cost)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            carta["id"], carta["name"], carta["set"]["name"],
            carta.get("rarity", ""), carta.get("hp", None),
            carta.get("convertedRetreatCost", None)
        ))

        # Insertar tipos
        for tipo in carta.get("types", []):
            cursor.execute("""
                INSERT INTO card_types (card_id, type) VALUES (%s, %s)
            """, (carta["id"], tipo))

        # Insertar ataques
        for ataque in carta.get("attacks", []):
            cursor.execute("""
                INSERT INTO attacks (card_id, name, converted_cost, damage, text)
                VALUES (%s, %s, %s, %s, %s)
            """, (
                carta["id"], ataque["name"], ataque["convertedEnergyCost"],
                ataque["damage"], ataque.get("text", "")
            ))

        # Insertar debilidades
        for debilidad in carta.get("weaknesses", []):
            cursor.execute("""
                INSERT INTO weaknesses (card_id, type, multiplier)
                VALUES (%s, %s, %s)
            """, (carta["id"], debilidad["type"], debilidad["value"]))

        # Insertar resistencias
        for resistencia in carta.get("resistances", []):
            cursor.execute("""
                INSERT INTO resistances (card_id, type, value)
                VALUES (%s, %s, %s)
            """, (carta["id"], resistencia["type"], resistencia["value"]))

        # Descargar imágenes
        for tipo_imagen, url in carta["images"].items():
            image_path = descargar_imagen(url, carta["id"], tipo_imagen)
            if image_path:
                cursor.execute("""
                    INSERT INTO card_images (card_id, image_type, url)
                    VALUES (%s, %s, %s)
                """, (carta["id"], tipo_imagen, image_path))

        # Insertar precios
        precios = carta.get("tcgplayer", {}).get("prices", {}).get("holofoil", {})
        if precios:
            cursor.execute("""
                INSERT INTO prices (card_id, market_price, updated_at)
                VALUES (%s, %s, %s)
            """, (
                carta["id"], precios.get("market"),
                carta["tcgplayer"].get("updatedAt")
            ))

        # Confirmar la inserción en la base de datos
        conn.commit()
        print(f"Carta {carta['id']} insertada correctamente.")

    except mysql.connector.Error as e:
        print(f"Error al insertar carta {carta['id']}: {e}")
        conn.rollback()  # Revertir en caso de error

# Función para obtener cartas desde la API y guardarlas en la base de datos
def obtener_cartas():
    headers = {"X-Api-Key": API_KEY}
    page = 1
    page_size = 250

    try:
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor(buffered=True)  # Manejo más seguro de resultados

        while True:
            params = {"page": page, "pageSize": page_size}
            response = requests.get(URL, headers=headers, params=params)

            if response.status_code == 200:
                data = response.json()["data"]
                if not data:
                    print("No hay más cartas para procesar.")
                    break

                print(f"Procesando página {page}, {len(data)} cartas encontradas.")

                for carta in data:
                    insertar_carta(cursor, conn, carta)  # Insertar cada carta

                page += 1
                time.sleep(1)  # Evitar exceder el límite de peticiones

            else:
                print(f"Error {response.status_code}: {response.text}")
                break

    except mysql.connector.Error as e:
        print(f"Error de conexión a MySQL: {e}")

    finally:
        if conn.is_connected():
            cursor.close()
            conn.close()
            print("Conexión cerrada.")

# Ejecutar el proceso al correr el script
if __name__ == "__main__":
    obtener_cartas()
