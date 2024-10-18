import { getConnection } from "../database/connection.js";
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';
import { RekognitionClient, IndexFacesCommand, DeleteFacesCommand ,CompareFacesCommand } from '@aws-sdk/client-rekognition';
import { S3Client, GetObjectCommand,PutObjectCommand,DeleteObjectCommand} from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
const saltRounds = 10; 

dotenv.config(); 
import { AWS_ACCESS_KEY_ID, AWS_REGION, AWS_SECRET_ACCESS_KEY, BUCKET_NAME } from "../config.js";

const rekognitionClient = new RekognitionClient({
    region: AWS_REGION,
    credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
    },
});

// Configuración de AWS
const s3Client = new S3Client({
    region: AWS_REGION,
    credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
    },
});


export const login = async (req, res) => {
    const { emailOrUsername, Contrasena, faceImage } = req.body; 

    if (!emailOrUsername) {
        return res.status(400).json({ msg: "Bad Request. Please provide a username/email" });
    }

    let pool;
    try {
        pool = await getConnection();
        const isEmail = /\S+@\S+\.\S+/.test(emailOrUsername);

        const [rows] = await pool.execute(`
            SELECT user_id, username, password_hash, is_face_recognition_enabled, face_recognition_image_url
            FROM users 
            WHERE ${isEmail ? 'email' : 'username'} = ?
        `, [emailOrUsername]);

        if (rows.length === 0) {
            return res.status(403).json({ msg: "Unauthorized. Incorrect credentials" });
        }

        const user = rows[0];

        if (faceImage) {
            if (!user.is_face_recognition_enabled || !user.face_recognition_image_url) {
                return res.status(403).json({ msg: "El reconocimiento facial no está habilitado en esta cuenta" });
            }

            // Validar la imagen
            if (!faceImage.startsWith('data:image/')) {
                return res.status(400).json({ msg: "Formato de imagen no válido." });
            }

            const compareParams = {
                SourceImage: {
                    Bytes: Buffer.from(faceImage.replace(/^data:image\/\w+;base64,/, ''), 'base64')
                },
                TargetImage: {
                    S3Object: {
                        Bucket: BUCKET_NAME,
                        Name: user.face_recognition_image_url
                    }
                },
                SimilarityThreshold: 90
            };

            try {
                const { FaceMatches } = await rekognitionClient.send(new CompareFacesCommand(compareParams));

                if (FaceMatches.length > 0) {
                    return res.status(200).json({
                        message: "Login successful (Face recognition)",
                        user: {
                            id: user.user_id,
                            username: user.username,
                        }
                    });
                } else {
                    return res.status(401).json({ error: "Rostros no coinciden" });
                }
            } catch (rekognitionError) {
                console.error('Error during face comparison:', rekognitionError);
                return res.status(500).json({ error: "Error en comparación de rostros" });
            }
        }

        if (!Contrasena) {
            return res.status(400).json({ msg: "Bad Request. Please provide a password" });
        }

        const match = await bcrypt.compare(Contrasena, user.password_hash);
        if (!match) {
            return res.status(401).json({ msg: "Unauthorized. Incorrect credentials" });
        }

        return res.status(200).json({
            message: "Login successful (Password)",
            user: {
                id: user.user_id,
                username: user.username,
            }
        });

    } catch (error) {
        console.error('Error during login:', error);
        return res.status(500).send(error.message);
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};


export const createUser = async (req, res) => {
    const { username, email, Foto, Contrasena, ConfirmarContrasena } = req.body;

    // Validar la entrada
    if (!username || !email || !Foto || !Contrasena || !ConfirmarContrasena) {
        return res.status(400).json({ error: 'Todos los campos son obligatorios' });
    }

    if (Contrasena !== ConfirmarContrasena) {
        return res.status(400).json({ error: 'Las contraseñas no coinciden' });
    }

    let pool;
    try {
        pool = await getConnection();

        // Verificar si el nombre de usuario o email ya existen
        const [existingUser] = await pool.execute('SELECT username, email FROM users WHERE username = ? OR email = ?', [username, email]);
        if (existingUser.length > 0) {
            return res.status(400).json({ error: 'El nombre de usuario o el email ya existen' });
        }

        // Decodificar la imagen base64
        const base64Data = Foto.replace(/^data:image\/\w+;base64,/, '');
        const imageData = Buffer.from(base64Data, 'base64');
        const imageKey = `Fotos_Perfil/${uuidv4()}_foto.png`;

        // Subir la imagen a S3
        await s3Client.send(new PutObjectCommand({
            Bucket: BUCKET_NAME,
            Key: imageKey,
            Body: imageData,
            ContentEncoding: 'base64',
            ContentType: 'image/png'
        }));

        const hashedPassword = await bcrypt.hash(Contrasena, 10);

        // Insertar el nuevo usuario
        const query = `
            INSERT INTO users (username, email, password_hash, profile_image_url)
            VALUES (?, ?, ?, ?)
        `;

        const result = await pool.execute(query, [
            username, 
            email, 
            hashedPassword, 
            imageKey  // Guardas el nombre de la imagen que subiste al bucket de S3
        ]);

        // Guardar la imagen en la tabla images
        const imageQuery = `
            INSERT INTO images (image_url, description)
            VALUES (?, ?)
        `;

        const imageResult = await pool.execute(imageQuery, [imageKey, 'Imagen de perfil de ' + username]);

        // Obtener el ID de la imagen insertada
        const imageId = imageResult[0].insertId; // ID de la imagen recién insertada

        // Marcar la imagen como actual en la tabla user_profile_images
        const userId = result[0].insertId; // ID del nuevo usuario
        const profileImageQuery = `
            INSERT INTO user_profile_images (user_id, image_id, is_current_profile_image)
            VALUES (?, ?, ?)
        `;

        await pool.execute(profileImageQuery, [userId, imageId, true]); // Usar imageId en lugar de result[0].insertId

        res.status(201).json({ message: "Usuario registrado con éxito" });
    } catch (error) {
        console.error('Error al registrar el usuario:', error);
        res.status(500).json({ error: "Error al registrar el usuario" });
    } finally {
        if (pool) {
            await pool.end();  // Esto cerraría el pool, si se desea hacer solo para el caso de pruebas
        }
    }
};


export const activateOrUpdateFaceRecognition = async (req, res) => {
    const { userId, faceImage, password } = req.body;

    if (!userId || !faceImage || !password) {
        return res.status(400).json({ error: 'User ID, imagen de reconocimiento facial y contraseña son obligatorios' });
    }

    let pool;
    try {
        pool = await getConnection();

        // Validar contraseña del usuario
        const [userResult] = await pool.execute('SELECT * FROM users WHERE user_id = ?', [userId]);
        if (userResult.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const user = userResult[0];
        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Contraseña incorrecta' });
        }

        // Eliminar imagen anterior si ya existe una
        if (user.face_recognition_image_url) {
            await s3Client.send(new DeleteObjectCommand({
                Bucket: BUCKET_NAME,
                Key: user.face_recognition_image_url
            }));
        }

        // Subir nueva imagen a S3
        const base64Data = faceImage.replace(/^data:image\/\w+;base64,/, '');
        const imageData = Buffer.from(base64Data, 'base64');
        const imageKey = `Fotos_Reconocimiento_Facial/${uuidv4()}_face.png`;

        await s3Client.send(new PutObjectCommand({
            Bucket: BUCKET_NAME,
            Key: imageKey,
            Body: imageData,
            ContentEncoding: 'base64',
            ContentType: 'image/png'
        }));

        // Actualizar el estado del usuario en la base de datos
        const updateUserQuery = `
            UPDATE users 
            SET face_recognition_image_url = ?, is_face_recognition_enabled = TRUE
            WHERE user_id = ?
        `;
        await pool.execute(updateUserQuery, [imageKey, userId]);

        res.status(200).json({ message: 'Reconocimiento facial activado/actualizado con éxito' });
    } catch (error) {
        console.error('Error al activar o actualizar el reconocimiento facial:', error);
        res.status(500).json({ error: 'Error al activar o actualizar el reconocimiento facial' });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};

export const deactivateFaceRecognition = async (req, res) => {
    const { userId, password } = req.body;

    if (!userId || !password) {
        return res.status(400).json({ error: 'User ID y contraseña son obligatorios' });
    }

    let pool;
    try {
        pool = await getConnection();

        // Validar contraseña del usuario
        const [userResult] = await pool.execute('SELECT * FROM users WHERE user_id = ?', [userId]);
        if (userResult.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const user = userResult[0];
        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({ error: 'Contraseña incorrecta' });
        }

        if (!user.face_recognition_image_url) {
            return res.status(400).json({ error: 'No hay imagen de reconocimiento facial configurada' });
        }

        // Eliminar la imagen de S3
        await s3Client.send(new DeleteObjectCommand({
            Bucket: BUCKET_NAME,
            Key: user.face_recognition_image_url
        }));

        // Actualizar el estado del usuario en la base de datos
        const updateUserQuery = `
            UPDATE users 
            SET face_recognition_image_url = NULL, is_face_recognition_enabled = FALSE
            WHERE user_id = ?
        `;
        await pool.execute(updateUserQuery, [userId]);

        res.status(200).json({ message: 'Reconocimiento facial desactivado y la imagen ha sido eliminada' });
    } catch (error) {
        console.error('Error al desactivar el reconocimiento facial:', error);
        res.status(500).json({ error: 'Error al desactivar el reconocimiento facial' });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};

export const getUserById = async (req, res) => {
    const { id } = req.params;
    let pool;
    try {
        pool = await getConnection();
        const [rows] = await pool.execute(`
            SELECT u.user_id, u.username, u.email, u.profile_image_url, 
                   u.face_recognition_image_url, u.is_face_recognition_enabled  
            FROM users u
            WHERE u.user_id = ?
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ msg: "Usuario no encontrado" });
        }

        const user = rows[0];
        let profileImageBase64 = null;
        let recognitionImageBase64 = null;

        // Obtener la imagen de perfil
        if (user.profile_image_url) {
            try {
                const profileCommand = new GetObjectCommand({
                    Bucket: BUCKET_NAME,
                    Key: user.profile_image_url
                });

                const s3ResponseProfile = await s3Client.send(profileCommand);
                const profileImageBuffer = await streamToPromise(s3ResponseProfile.Body);
                profileImageBase64 = `data:image/png;base64,${profileImageBuffer.toString('base64')}`;
            } catch (error) {
                console.error('Error al obtener la imagen de perfil desde S3:', error);
                return res.status(500).json({ msg: "Error al obtener la imagen de perfil" });
            }
        }

        // Obtener la imagen de reconocimiento facial
        if (user.face_recognition_image_url) {
            try {
                const recognitionCommand = new GetObjectCommand({
                    Bucket: BUCKET_NAME,
                    Key: user.face_recognition_image_url
                });

                const s3ResponseRecognition = await s3Client.send(recognitionCommand);
                const recognitionImageBuffer = await streamToPromise(s3ResponseRecognition.Body);
                recognitionImageBase64 = `data:image/png;base64,${recognitionImageBuffer.toString('base64')}`;
            } catch (error) {
                console.error('Error al obtener la imagen de reconocimiento facial desde S3:', error);
                return res.status(500).json({ msg: "Error al obtener la imagen de reconocimiento facial" });
            }
        }

        res.status(200).json({
            user_id: user.user_id,
            username: user.username,
            email: user.email,
            profile_image: profileImageBase64,  // Imagen de perfil en base64
            face_recognition_image: recognitionImageBase64,  // Imagen de reconocimiento facial en base64
            is_face_recognition_enabled: user.is_face_recognition_enabled  // Devolver el estado del reconocimiento facial
        });
    } catch (error) {
        console.error('Error al obtener el usuario:', error);
        res.status(500).json({ msg: "Error al obtener el usuario" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};

const streamToPromise = (stream) => {
    return new Promise((resolve, reject) => {
        const chunks = [];
        stream.on('data', (chunk) => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', (err) => reject(err));
    });
};

export const updateUserProfile = async (req, res) => {
    const { userId, newUsername, newEmail, newProfileImage, password } = req.body;

    if (!userId || !password) {
        return res.status(400).json({ error: 'El ID de usuario y la contraseña son obligatorios' });
    }

    let pool;
    try {
        pool = await getConnection();

        // Verificar si la contraseña es correcta
        const [userResult] = await pool.execute('SELECT password_hash FROM users WHERE user_id = ?', [userId]);
        if (userResult.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const user = userResult[0];
        const isPasswordMatch = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordMatch) {
            return res.status(401).json({ error: 'Contraseña incorrecta' });
        }

        // Si se envía un nuevo nombre de usuario, verificar que no exista otro con el mismo nombre
        if (newUsername) {
            const [usernameResult] = await pool.execute('SELECT username FROM users WHERE username = ? AND user_id != ?', [newUsername, userId]);
            if (usernameResult.length > 0) {
                return res.status(400).json({ error: 'El nombre de usuario ya existe' });
            }
        }

        // Si se envía un nuevo correo electrónico, verificar que no exista otro con el mismo correo
        if (newEmail) {
            const [emailResult] = await pool.execute('SELECT email FROM users WHERE email = ? AND user_id != ?', [newEmail, userId]);
            if (emailResult.length > 0) {
                return res.status(400).json({ error: 'El correo electrónico ya está en uso' });
            }

            // Verificar que el correo tenga un formato válido
            const emailRegex = /\S+@\S+\.\S+/;
            if (!emailRegex.test(newEmail)) {
                return res.status(400).json({ error: 'Correo electrónico no válido' });
            }
        }

        // Procesar la imagen si se proporciona una
        let profileImageUrl = null;
        if (newProfileImage) {
            // Decodificar la imagen base64
            const base64Data = newProfileImage.replace(/^data:image\/\w+;base64,/, '');
            const imageData = Buffer.from(base64Data, 'base64');
            const imageKey = `Fotos_Perfil/${uuidv4()}_foto.png`;

            // Subir la imagen a S3
            await s3Client.send(new PutObjectCommand({
                Bucket: BUCKET_NAME,
                Key: imageKey,
                Body: imageData,
                ContentEncoding: 'base64',
                ContentType: 'image/png'
            }));

            profileImageUrl = imageKey;

            // Guardar la imagen en la tabla images
            const imageQuery = `
                INSERT INTO images (image_url, description)
                VALUES (?, ?)
            `;
            const [imageResult] = await pool.execute(imageQuery, [imageKey, 'Imagen de perfil de ' + newUsername || user.username]);

            // Actualizar o insertar la imagen de perfil en user_profile_images
            const profileImageQuery = `
                INSERT INTO user_profile_images (user_id, image_id, is_current_profile_image)
                VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE image_id = VALUES(image_id), is_current_profile_image = VALUES(is_current_profile_image)
            `;

            await pool.execute(profileImageQuery, [userId, imageResult.insertId, true]);
        }

        // Actualizar los campos en la base de datos
        const updateFields = [];
        const updateValues = [];

        if (newUsername) {
            updateFields.push('username = ?');
            updateValues.push(newUsername);
        }
        if (newEmail) {
            updateFields.push('email = ?');
            updateValues.push(newEmail);
        }
        if (profileImageUrl) {
            updateFields.push('profile_image_url = ?');
            updateValues.push(profileImageUrl);
        }

        if (updateFields.length > 0) {
            const updateQuery = `
                UPDATE users
                SET ${updateFields.join(', ')}
                WHERE user_id = ?
            `;
            updateValues.push(userId);

            await pool.execute(updateQuery, updateValues);
        }

        res.status(200).json({ message: 'Perfil actualizado correctamente' });

    } catch (error) {
        console.error('Error al actualizar el perfil del usuario:', error);
        res.status(500).json({ error: 'Error al actualizar el perfil del usuario' });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};


export const deleteUserAccount = async (req, res) => {
    const { userId, password } = req.body;

    if (!userId || !password) {
        return res.status(400).json({ error: 'El ID de usuario y la contraseña son obligatorios' });
    }

    let pool;
    try {
        pool = await getConnection();

        // Verificar si el usuario existe y obtener el hash de la contraseña
        const [userResult] = await pool.execute('SELECT password_hash FROM users WHERE user_id = ?', [userId]);
        if (userResult.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const user = userResult[0];
        const isPasswordMatch = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordMatch) {
            return res.status(401).json({ error: 'Contraseña incorrecta' });
        }

        // Obtener imágenes de perfil asociadas al usuario
        const [profileImages] = await pool.execute(`SELECT user_profile_images.image_id, images.image_url 
            FROM user_profile_images 
            INNER JOIN images ON user_profile_images.image_id = images.image_id 
            WHERE user_profile_images.user_id = ?`, [userId]);

        const imageIdsToDelete = [];

        // Eliminar imágenes de perfil de S3 y recopilarlas para eliminar de la tabla images
        for (const profileImage of profileImages) {
            const imageKey = profileImage.image_url; // URL de la imagen
            imageIdsToDelete.push(profileImage.image_id); // Almacena el ID de la imagen para eliminación

            if (imageKey) {
                await s3Client.send(new DeleteObjectCommand({
                    Bucket: BUCKET_NAME,
                    Key: imageKey // Esto debe ser solo el Key
                }));
            } else {
                console.error('Error: image_url no está definido para el profileImage', profileImage);
            }
        }

        // Obtener álbumes del usuario
        const [albums] = await pool.execute('SELECT album_id FROM albums WHERE user_id = ?', [userId]);

        // Recopilar todos los image_ids de los álbumes
        for (const album of albums) {
            const [albumImages] = await pool.execute(`SELECT album_images.image_id 
                FROM album_images 
                WHERE album_id = ?`, [album.album_id]);

            for (const albumImage of albumImages) {
                imageIdsToDelete.push(albumImage.image_id); // Agregar el ID de la imagen del álbum

                // Obtener la URL de la imagen y eliminar de S3
                const [imageToDelete] = await pool.execute(`SELECT images.image_url 
                    FROM images 
                    WHERE image_id = ?`, [albumImage.image_id]);
                const imageKey = imageToDelete[0]?.image_url;
                if (imageKey) {
                    await s3Client.send(new DeleteObjectCommand({
                        Bucket: BUCKET_NAME,
                        Key: imageKey
                    }));
                } else {
                    console.error('Error: image_url no está definido para la imagen del álbum', imageToDelete);
                }
            }
        }

        // Eliminar todos los registros del usuario de la base de datos
        await pool.execute('DELETE FROM user_profile_images WHERE user_id = ?', [userId]);
        await pool.execute('DELETE FROM album_images WHERE album_id IN (SELECT album_id FROM albums WHERE user_id = ?)', [userId]);
        await pool.execute('DELETE FROM albums WHERE user_id = ?', [userId]);

        // Asegúrate de que imageIdsToDelete contenga IDs antes de eliminar
        if (imageIdsToDelete.length > 0) {
            // Eliminar imágenes de la tabla images
            const placeholders = imageIdsToDelete.map(() => '?').join(',');
            await pool.execute(`DELETE FROM images WHERE image_id IN (${placeholders})`, imageIdsToDelete);
        }

        // Eliminar al usuario
        await pool.execute('DELETE FROM users WHERE user_id = ?', [userId]);

        res.status(200).json({ message: 'Cuenta eliminada correctamente' });

    } catch (error) {
        console.error('Error al eliminar la cuenta del usuario:', error);
        res.status(500).json({ error: 'Error al eliminar la cuenta del usuario' });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};


