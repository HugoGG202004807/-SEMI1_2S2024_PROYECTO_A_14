CREATE DATABASE IF NOT EXISTS pokemon_db;
USE pokemon_db;
CREATE TABLE pokemon_cards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    evolves_from VARCHAR(255),
    evolves_to JSON,
    types JSON,
    attacks JSON,
    weaknesses JSON,
    image LONGBLOB
);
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
CREATE TABLE IF NOT EXISTS user_profile_images (
    user_id INT NOT NULL,
    image_id INT NOT NULL,
    is_current_profile_image BOOLEAN DEFAULT FALSE,  -- Marca si es la imagen actual de perfil
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,  -- Fecha en que se subió esta imagen
    PRIMARY KEY (user_id, image_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (image_id) REFERENCES images(image_id) ON DELETE CASCADE
);

27044c4e-0023-4967-bcf5-2c22beb7751b 