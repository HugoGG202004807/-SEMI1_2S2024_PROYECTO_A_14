import { getConnection } from "../database/connection.js";
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';
import { RekognitionClient,DetectLabelsCommand ,DetectTextCommand , IndexFacesCommand, DeleteFacesCommand ,CompareFacesCommand } from '@aws-sdk/client-rekognition';
import { S3Client, GetObjectCommand,PutObjectCommand,DeleteObjectCommand} from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from 'uuid';
import { TranslateClient, TranslateTextCommand } from "@aws-sdk/client-translate";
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

const translateClient = new TranslateClient({
    region: AWS_REGION,
    credentials: {
        accessKeyId: AWS_ACCESS_KEY_ID,
        secretAccessKey: AWS_SECRET_ACCESS_KEY,
    },
});

export const createAlbum = async (req, res) => {
    const { userId, albumName } = req.body;

    // Validar la entrada
    if (!userId || !albumName) {
        return res.status(400).json({ error: 'El ID del usuario y el nombre del álbum son obligatorios' });
    }

    let pool;
    try {
        pool = await getConnection();

        // Insertar el nuevo álbum
        const query = `
            INSERT INTO albums (user_id, album_name)
            VALUES (?, ?)
        `;
        const result = await pool.execute(query, [userId, albumName]);

        res.status(200).json({ message: "Álbum creado con éxito", albumId: result[0].insertId });
    } catch (error) {
        console.error('Error al crear el álbum:', error);
        res.status(500).json({ error: "Error al crear el álbum" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};

export const updateAlbumName = async (req, res) => {
    const { id,album_name } = req.body;  // Nuevo nombre del álbum

    if (!album_name) {
        return res.status(400).json({ msg: "El nombre del álbum es obligatorio" });
    }

    let pool;
    try {
        pool = await getConnection();

        // Actualizar el nombre del álbum
        const [result] = await pool.execute(`
            UPDATE albums 
            SET album_name = ?
            WHERE album_id = ?
        `, [album_name, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ msg: "Álbum no encontrado" });
        }

        res.status(200).json({ msg: "Nombre del álbum actualizado correctamente" });
    } catch (error) {
        console.error('Error al actualizar el nombre del álbum:', error);
        res.status(500).json({ msg: "Error al actualizar el nombre del álbum" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};


export const addImageToAlbum = async (req, res) => {
    const { albumId, imageName, description, Foto } = req.body;

    // Validar la entrada
    if (!albumId || !imageName || !Foto) {
        return res.status(400).json({ error: 'El álbum, nombre de la imagen y la imagen son obligatorios' });
    }

    let pool;
    try {
        pool = await getConnection();

        // Decodificar la imagen base64
        const base64Data = Foto.replace(/^data:image\/\w+;base64,/, '');
        const imageData = Buffer.from(base64Data, 'base64');
        const imageKey = `Fotos_Publicadas/${uuidv4()}_${imageName}.png`;

        // Subir la imagen a S3
        await s3Client.send(new PutObjectCommand({
            Bucket: BUCKET_NAME,
            Key: imageKey,
            Body: imageData,
            ContentEncoding: 'base64',
            ContentType: 'image/png'
        }));

        // Insertar la imagen en la tabla images
        const imageQuery = `
            INSERT INTO images (image_url, description)
            VALUES (?, ?)
        `;
        const imageResult = await pool.execute(imageQuery, [imageKey, description]);

        // Obtener el imageId de la imagen recién creada
        const imageId = imageResult[0].insertId;

        // Relacionar la imagen con el álbum en la tabla album_images
        const albumImageQuery = `
            INSERT INTO album_images (album_id, image_id)
            VALUES (?, ?)
        `;
        await pool.execute(albumImageQuery, [albumId, imageId]);

        res.status(201).json({ message: "Imagen agregada al álbum con éxito" });
    } catch (error) {
        console.error('Error al subir la imagen:', error);
        res.status(500).json({ error: "Error al subir la imagen" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};

export const getImagesFromAlbum = async (req, res) => {
    const { id } = req.params;  // ID del álbum

    if (!id) {
        return res.status(400).json({ msg: "Bad Request. Please provide an album ID" });
    }

    let pool;
    try {
        pool = await getConnection();

        // Obtener las imágenes del álbum
        const [imageRows] = await pool.execute(`
            SELECT img.image_id, img.image_url, img.description
            FROM album_images ai
            JOIN images img ON ai.image_id = img.image_id
            WHERE ai.album_id = ?
        `, [id]);

        if (imageRows.length === 0) {
            return res.status(404).json({ msg: "No se encontraron imágenes en este álbum" });
        }

        const albumImages = [];

        // Recorrer las imágenes y obtener cada imagen desde S3
        for (const image of imageRows) {
            let imageBase64 = null;

            if (image.image_url) {
                try {
                    const command = new GetObjectCommand({
                        Bucket: BUCKET_NAME,
                        Key: image.image_url
                    });

                    const s3Response = await s3Client.send(command);
                    const imageBuffer = await streamToPromise(s3Response.Body);
                    imageBase64 = `data:image/png;base64,${imageBuffer.toString('base64')}`;
                } catch (error) {
                    console.error(`Error al obtener la imagen desde S3 para image_id ${image.image_id}:`, error);
                    return res.status(500).json({ msg: "Error al obtener la imagen del álbum" });
                }
            }

            // Agregar la imagen en formato base64 y su URL al array de imágenes
            albumImages.push({
                image_id: image.image_id,
                description: image.description,
                image_base64: imageBase64, // La imagen en formato base64
                image_url: image.image_url   // La URL de la imagen
            });
        }

        // Devolver la lista de imágenes en base64 y sus URLs
        res.status(200).json(albumImages);

    } catch (error) {
        console.error('Error al obtener las imágenes del álbum:', error);
        res.status(500).json({ msg: "Error al obtener las imágenes del álbum" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};


export const deleteAlbumAndImages = async (req, res) => {
    const { id } = req.body;  // ID del álbum
    let pool;
    try {
        pool = await getConnection();

        // Obtener todas las imágenes del álbum
        const [imageRows] = await pool.execute(`
            SELECT img.image_url 
            FROM album_images ai
            JOIN images img ON ai.image_id = img.image_id
            WHERE ai.album_id = ?
        `, [id]);

        // Eliminar las imágenes del bucket S3
        for (const image of imageRows) {
            try {
                const command = new DeleteObjectCommand({
                    Bucket: BUCKET_NAME,
                    Key: image.image_url
                });
                await s3Client.send(command);
            } catch (error) {
                console.error(`Error al eliminar la imagen de S3: ${image.image_url}`, error);
                return res.status(500).json({ msg: "Error al eliminar las imágenes del bucket" });
            }
        }

        // Eliminar las imágenes del álbum en la base de datos
        await pool.execute(`
            DELETE FROM images 
            WHERE image_id IN (SELECT image_id FROM album_images WHERE album_id = ?)
        `, [id]);

        // Eliminar el álbum de la base de datos
        const [albumResult] = await pool.execute(`
            DELETE FROM albums 
            WHERE album_id = ?
        `, [id]);

        if (albumResult.affectedRows === 0) {
            return res.status(404).json({ msg: "Álbum no encontrado" });
        }

        res.status(200).json({ msg: "Álbum y todas las imágenes asociadas eliminadas correctamente" });
    } catch (error) {
        console.error('Error al eliminar el álbum y sus imágenes:', error);
        res.status(500).json({ msg: "Error al eliminar el álbum y sus imágenes" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};

export const getProfileImages = async (req, res) => {
    const { id } = req.params;  // Obteniendo el userId de los parámetros

    if (!id) {
        return res.status(400).json({ msg: "Bad Request. Please provide a user ID" });
    }

    let pool;
    try {
        pool = await getConnection();

        // Consultar todas las imágenes del usuario
        const [imageRows] = await pool.execute(`
            SELECT img.image_id, img.image_url, img.description
            FROM user_profile_images upi
            JOIN images img ON upi.image_id = img.image_id
            WHERE upi.user_id = ?
        `, [id]);

        if (imageRows.length === 0) {
            return res.status(404).json({ msg: "No se encontraron imágenes para este usuario" });
        }

        const userImages = [];

        // Recorrer las imágenes y obtener cada imagen desde S3
        for (const image of imageRows) {
            let imageBase64 = null;

            if (image.image_url) {
                try {
                    const command = new GetObjectCommand({
                        Bucket: BUCKET_NAME,
                        Key: image.image_url
                    });

                    const s3Response = await s3Client.send(command);
                    const imageBuffer = await streamToPromise(s3Response.Body);
                    imageBase64 = `data:image/png;base64,${imageBuffer.toString('base64')}`;
                } catch (error) {
                    console.error(`Error al obtener la imagen desde S3 para image_id ${image.image_id}:`, error);
                    return res.status(500).json({ msg: "Error al obtener la imagen del usuario" });
                }
            }

            // Agregar la imagen en formato base64 y su URL al array de imágenes
            userImages.push({
                image_id: image.image_id,
                description: image.description,
                image_base64: imageBase64, // La imagen en formato base64
                image_url: image.image_url   // La URL de la imagen
            });
        }

        // Devolver la lista de imágenes en base64 y sus URLs
        res.status(200).json(userImages);

    } catch (error) {
        console.error('Error al obtener las imágenes del usuario:', error);
        res.status(500).json({ msg: "Error al obtener las imágenes del usuario" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};

function streamToPromise(stream) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        stream.on('data', chunk => chunks.push(chunk));
        stream.on('error', reject);
        stream.on('end', () => resolve(Buffer.concat(chunks)));
    });
}

export const getAlbums = async (req, res) => {
    const { id } = req.params; // Obteniendo userId de los parámetros

    if (!id) {
        return res.status(400).json({ msg: "Bad Request. Se necesita el ID de Usuario. " });
    }

    let pool;
    try {
        pool = await getConnection();

        const [rows] = await pool.execute(`
            SELECT album_id, album_name, created_at
            FROM albums
            WHERE user_id = ?
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ msg: "No albums found for this user" });
        }

        res.status(200).json(rows); // Retornando los álbumes
    } catch (error) {
        console.error('Error fetching albums:', error);
        return res.status(500).json({ msg: "Error fetching albums" });
    } finally {
        if (pool) {
            await pool.end();  // Cierra el pool si es necesario
        }
    }
};

export const deleteImageFromAlbum = async (req, res) => {
    const { albumId, imageId } = req.body;  // ID del álbum y ID de la imagen

    if (!albumId || !imageId) {
        return res.status(400).json({ msg: "Bad Request. Please provide both album ID and image ID" });
    }

    let pool;
    try {
        pool = await getConnection();

        // Obtener la URL de la imagen desde la base de datos
        const [imageRows] = await pool.execute(`
            SELECT img.image_url 
            FROM album_images ai
            JOIN images img ON ai.image_id = img.image_id
            WHERE ai.album_id = ? AND img.image_id = ?
        `, [albumId, imageId]);

        if (imageRows.length === 0) {
            return res.status(404).json({ msg: "Imagen no encontrada en este álbum" });
        }

        const imageUrl = imageRows[0].image_url;

        // Eliminar la imagen del bucket S3
        try {
            const command = new DeleteObjectCommand({
                Bucket: BUCKET_NAME,
                Key: imageUrl
            });
            await s3Client.send(command);
        } catch (error) {
            console.error(`Error al eliminar la imagen de S3: ${imageUrl}`, error);
            return res.status(500).json({ msg: "Error al eliminar la imagen del bucket" });
        }

        // Eliminar la imagen de la base de datos
        await pool.execute(`
            DELETE FROM images 
            WHERE image_id = ?
        `, [imageId]);

        // Eliminar la referencia de la imagen del álbum
        await pool.execute(`
            DELETE FROM album_images 
            WHERE album_id = ? AND image_id = ?
        `, [albumId, imageId]);

        res.status(200).json({ msg: "Imagen eliminada correctamente del álbum" });
    } catch (error) {
        console.error('Error al eliminar la imagen del álbum:', error);
        res.status(500).json({ msg: "Error al eliminar la imagen del álbum" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};

//const translateClient = new TranslateClient({ region: 'YOUR_AWS_REGION' });

export const getImageDetails = async (req, res) => {
    const { imageId } = req.body;

    if (!imageId) {
        return res.status(400).json({ msg: "Bad Request. Please provide an image ID2" });
    }

    let pool;
    try {
        pool = await getConnection();

        // Obtener la descripción y URL de la imagen desde la base de datos
        const [imageRows] = await pool.execute(`
            SELECT img.image_url, img.description
            FROM images img
            WHERE img.image_id = ?
        `, [imageId]);

        if (imageRows.length === 0) {
            return res.status(404).json({ msg: "Imagen no encontrada" });
        }

        const imageData = imageRows[0];
        const { image_url, description } = imageData;

        // Traducir la descripción a tres idiomas
        const translations = await translateDescription(description);

        // Analizar la imagen utilizando Rekognition
        const labels = await analyzeImage(image_url);

        res.status(200).json({
            image_url,
            description,
            translations,
            labels
        });
    } catch (error) {
        console.error('Error al obtener los detalles de la imagen:', error);
        res.status(500).json({ msg: "Error al obtener los detalles de la imagen" });
    } finally {
        if (pool) {
            await pool.end();
        }
    }
};


export const getImageText = async (req, res) => {
    const { Foto } = req.body;

    // Validar la entrada
    if (!Foto ) {
        return res.status(400).json({ error: 'La imagen es obligatoria' });
    }
    // Decodificar la imagen base64
    const base64Data = Foto.replace(/^data:image\/\w+;base64,/, '');
    const imageData = Buffer.from(base64Data, 'base64');
    try {
        // Analizar la imagen utilizando Rekognition
        const text = await analyzeImageText(imageData);
        res.status(200).json({
           text,
        });
    } catch (error) {
        console.error('Error al obtener los detalles de la imagen:', error);
        res.status(500).json({ msg: "Error al obtener los detalles de la imagen" });
    } 
};

// Función para traducir la descripción a tres idiomas
const translateDescription = async (description) => {
    const targetLanguages = ['es', 'fr', 'de']; // Idiomas de destino (español, francés, alemán)
    const translations = {};

    try {
        const translatePromises = targetLanguages.map(async (lang) => {
            const command = new TranslateTextCommand({
                Text: description,
                SourceLanguageCode: 'auto', // Detectar automáticamente el idioma
                TargetLanguageCode: lang
            });
            const response = await translateClient.send(command);
            translations[lang] = response.TranslatedText;
        });

        await Promise.all(translatePromises);
    } catch (error) {
        console.error('Error al traducir la descripción:', error);
    }

    return translations;
};

// Función para analizar la imagen utilizando Rekognition
const analyzeImage = async (imageUrl) => {
    const params = {
        Image: {
            S3Object: {
                Bucket: BUCKET_NAME,
                Name: imageUrl
            }
        },
        MaxLabels: 10, // Máximo de etiquetas a obtener
        MinConfidence: 75 // Confianza mínima para las etiquetas
    };

    try {
        const command = new DetectLabelsCommand(params);
        const response = await rekognitionClient.send(command);
        return response.Labels.slice(0, 10); // Devolver máximo 10 etiquetas
    } catch (error) {
        console.error('Error al analizar la imagen con Rekognition:', error);
        return [];
    }
};

const analyzeImageText = async (imageData) => {
    try {
      // Crear el comando Rekognition para detectar texto en la imagen
      const command = new DetectTextCommand({
        Image: {
          Bytes: imageData, // La imagen debe ser en formato buffer
        },
      });
  
      // Ejecutar el comando detectText en Rekognition
      const response = await rekognitionClient.send(command);
      
      // Procesar la respuesta para obtener el texto detectado
      const linesText  = response.TextDetections
        .filter((text) => text.Type === 'LINE') // Filtrar solo líneas de texto
        .map((text) => text.DetectedText)
        .join(' ');
     const wordsText = response.TextDetections
        .filter((text) => text.Type === 'WORD') // Filtrar solo palabras
        .map((text) => text.DetectedText)
        .join('  ');
        const finalText = linesText
        ? `${linesText}\n\n\nPalabras:\n${wordsText}`
        : `Palabras: ${wordsText}`;
  
      return finalText; 
    } catch (error) {
      console.error("Error al analizar el texto de la imagen:", error);
      throw new Error("No se pudo extraer el texto de la imagen");
    }
  };