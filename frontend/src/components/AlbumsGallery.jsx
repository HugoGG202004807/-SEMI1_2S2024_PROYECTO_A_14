import React, { useState, useEffect } from 'react';
import './styles/AlbumsGallery.css'; // Asegúrate de tener los estilos necesarios
import ImageModal from './ImageModal'; // Importar el componente del modal

const apiUrl = import.meta.env.VITE_API_URL; // URL de la API

const AlbumsGallery = () => {
    const userId = localStorage.getItem('id');
    const [albums, setAlbums] = useState([]);
    const [selectedImage, setSelectedImage] = useState(null); // Imagen seleccionada para el modal
    const [isModalOpen, setIsModalOpen] = useState(false); // Control del modal

    // Función para obtener los álbumes y sus imágenes
    const getAlbumsWithImages = async () => {
        try {
            const response = await fetch(`${apiUrl}/albums/getAlbum/${userId}`);
            const albumsData = await response.json();
            
            // Para cada álbum, obtener las imágenes asociadas
            const albumsWithImages = await Promise.all(
                albumsData.map(async (album) => {
                    const imagesResponse = await fetch(`${apiUrl}/albums/getAlbumImages/${album.album_id}`);
                    const images = await imagesResponse.json();
                    return { ...album, images };
                })
            );
            
            setAlbums(albumsWithImages);
        } catch (error) {
            console.error('Error al obtener los álbumes y sus imágenes:', error);
        }
    };

    // Llamar la función cuando se cargue el componente
    useEffect(() => {
        getAlbumsWithImages();
    }, []);

    // Función para abrir el modal con la imagen seleccionada
    const handleImageClick = (image) => {
        setSelectedImage(image);
        setIsModalOpen(true); // Abrir el modal
    };

    // Función para cerrar el modal
    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedImage(null); // Limpiar la imagen seleccionada
    };

    return (
        <div className="albums-gallery">
            <h3>Mis Álbumes</h3>
            {albums.length > 0 ? (
                albums.map((album) => (
                    <div key={album.album_id} className="album-section">
                        <h4>{album.album_name}</h4>
                        <div className="album-row">
                            {album.images.length > 0 ? (
                                album.images.map((image) => (
                                    <div key={image.image_id} className="album-item" onClick={() => handleImageClick(image)}>
                                        <img src={image.image_base64} alt={image.description} />
                                    </div>
                                ))
                            ) : (
                                <p>No hay imágenes disponibles en este álbum.</p>
                            )}
                        </div>
                    </div>
                ))
            ) : (
                <p>No hay álbumes disponibles.</p>
            )}

            {/* Usar el modal de imagen */}
            <ImageModal isOpen={isModalOpen} image={selectedImage} onClose={closeModal} />
        </div>
    );
};

export default AlbumsGallery;
