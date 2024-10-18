-- Crear la base de datos
CREATE DATABASE IF NOT EXISTS card_db;
USE card_db;

-- Tabla principal de cartas
CREATE TABLE cards (
    id VARCHAR(20) PRIMARY KEY,       -- Identificador único de la carta (PK)
    name VARCHAR(100) NOT NULL,        -- Nombre de la carta
    set_name VARCHAR(100),             -- Set al que pertenece
    rarity VARCHAR(50),                -- Rareza de la carta
    hp INT,                            -- Puntos de salud (para cartas Pokémon)
    retreat_cost INT                   -- Costo de retirada en energías
);

-- Tabla para las rutas de imágenes de cartas
CREATE TABLE card_images (
    id INT AUTO_INCREMENT PRIMARY KEY, -- ID único
    card_id VARCHAR(20),               -- FK a cards
    image_type ENUM('small', 'large'), -- Tipo de imagen (pequeña o grande)
    url VARCHAR(255) NOT NULL,         -- Ruta o URL de la imagen
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Tabla de tipos de carta
CREATE TABLE card_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    card_id VARCHAR(20),               -- FK a cards
    type VARCHAR(50),                  -- Tipo (e.g., Metal, Psychic)
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Tabla de ataques
CREATE TABLE attacks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    card_id VARCHAR(20),               -- FK a cards
    name VARCHAR(100) NOT NULL,        -- Nombre del ataque
    converted_cost INT,                -- Costo total en energías
    damage VARCHAR(10),                -- Daño del ataque
    text TEXT,                         -- Descripción del efecto del ataque
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Tabla para los costos de energía
CREATE TABLE energy_costs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    attack_id INT,                     -- FK a attacks
    energy_type VARCHAR(50),           -- Tipo de energía (e.g., Metal, Colorless)
    FOREIGN KEY (attack_id) REFERENCES attacks(id) ON DELETE CASCADE
);

-- Tabla de debilidades
CREATE TABLE weaknesses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    card_id VARCHAR(20),               -- FK a cards
    type VARCHAR(50),                  -- Tipo de debilidad (e.g., Fire)
    multiplier VARCHAR(10),            -- Multiplicador de daño (e.g., ×2)
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Tabla de resistencias
CREATE TABLE resistances (
    id INT AUTO_INCREMENT PRIMARY KEY,
    card_id VARCHAR(20),               -- FK a cards
    type VARCHAR(50),                  -- Tipo de resistencia (e.g., Psychic)
    value VARCHAR(10),                 -- Valor de resistencia (e.g., -20)
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Tabla para los precios
CREATE TABLE prices (
    card_id VARCHAR(20),               -- FK a cards
    market_price DECIMAL(10, 2),       -- Precio de mercado
    updated_at TIMESTAMP,              -- Fecha de última actualización
    PRIMARY KEY (card_id),
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL, -- Contraseña encriptada
    profile_image_url VARCHAR(255),  -- URL de la imagen de perfil actual
    face_recognition_image_url VARCHAR(255), -- Imagen de reconocimiento facial
    is_face_recognition_enabled BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla para las imágenes de los usuarios
CREATE TABLE IF NOT EXISTS user_images (
    image_id INT AUTO_INCREMENT PRIMARY KEY, -- ID único para la imagen
    user_id INT NOT NULL,                     -- FK a users
    url VARCHAR(255) NOT NULL,                -- URL de la imagen
    is_current_profile_image BOOLEAN DEFAULT FALSE,  -- Marca si es la imagen actual de perfil
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,  -- Fecha en que se subió esta imagen
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Tabla para los mazos (decks)
CREATE TABLE IF NOT EXISTS decks (
    deck_id INT AUTO_INCREMENT PRIMARY KEY, -- ID único para el mazo
    user_id INT NOT NULL,                   -- FK a users
    deck_name VARCHAR(100),                 -- Nombre del mazo
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,  -- Fecha de creación del mazo
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Tabla para las cartas en cada mazo
CREATE TABLE IF NOT EXISTS deck_cards (
    deck_id INT NOT NULL,                   -- FK a decks
    card_id VARCHAR(20) NOT NULL,          -- FK a cards
    PRIMARY KEY (deck_id, card_id),        -- Combinación única
    FOREIGN KEY (deck_id) REFERENCES decks(deck_id) ON DELETE CASCADE,
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
);


27044c4e-0023-4967-bcf5-2c22beb7751b 