import React, { useState, useEffect } from 'react';
import './styles/ImageModal.css'; // Asegúrate de tener los estilos necesarios
const apiUrl = import.meta.env.VITE_API_URL; // URL de la API

const ImageModal = ({ isOpen, image, onClose }) => {
    const [selectedLanguage, setSelectedLanguage] = useState('es'); // Estado para el idioma seleccionado
    const [translatedDescription, setTranslatedDescription] = useState(''); // Estado para la descripción traducida
    const [labels, setLabels] = useState([]); // Estado para las etiquetas de la imagen

    const handleLanguageChange = (e) => {
        setSelectedLanguage(e.target.value);
    };

    const getImageDetails = async () => {
        try {
            const response = await fetch(`${apiUrl}/albums/getImageDetail`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ imageId: image.image_id }),
            });
            const data = await response.json();
            setTranslatedDescription(data.translations || {});
            setLabels(data.labels || []);
        } catch (error) {
            console.error('Error al obtener los detalles de la imagen:', error);
        }
    };

    useEffect(() => {
        if (image && image.image_id) {
            getImageDetails();
        }
    }, [image]);

    if (!isOpen || !image) {
        return null; // No mostrar el modal si no está abierto o no hay imagen
    }

    return (
        <div className="modal">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>{image.title || 'Imagen'}</h3>
                </div>

                <div className="modal-body">
                    <div className="image-description-wrapper">
                        <div className="image-section">
                            <img 
                                src={image.image_base64} 
                                alt={image.description} 
                                className="modal-image" 
                            />
                        </div>

                        <div className="description-section">
                            <p><strong>Descripción:</strong></p>
                            <p>{translatedDescription[selectedLanguage] || image.description}</p>

                            <label htmlFor="language-select">Seleccionar idioma:</label>
                            <select id="language-select" value={selectedLanguage} onChange={handleLanguageChange}>
                                <option value="es">Español</option>
                                <option value="de">Alemán</option>
                                <option value="fr">Francés</option>
                            </select>
                        </div>
                    </div>

                    <div className="tags-section">
                        <p><strong>Etiquetas:</strong></p>
                        <div className="tags">
                            {labels.length > 0 ? (
                                labels.map((label, index) => (
                                    <span key={index} className="tag">{label.Name}</span>
                                ))
                            ) : (
                                <p>No hay etiquetas disponibles.</p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="modal-footer">
                    <button onClick={onClose} className="btn">Regresar</button>
                </div>
            </div>
        </div>
    );
};

export default ImageModal;
