import React, { useState, useEffect } from 'react';
import './styles/ProfilePhotoGallery.css';

const apiUrl = import.meta.env.VITE_API_URL; // URL de la API

const ProfilePhotoGallery = () => {
    const userId = localStorage.getItem('id');
    const [profilePhotos, setProfilePhotos] = useState([]);

    const getProfilePhotos = async () => {
        try {
            const response = await fetch(`${apiUrl}/albums/getProfilePictures/${userId}`);
            const data = await response.json();
            setProfilePhotos(data);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        getProfilePhotos();
    }, []);


    return (
        <div className="profile-photo-gallery">
            <h3>Fotografías de perfil</h3>
            <div className="album-row">
                {profilePhotos.length > 0 ? (
                    profilePhotos.map((photo) => (
                        <div key={photo.image_id} className="album-item">
                            <img src={photo.image_base64} alt={photo.description} />
                            <p>{photo.description}</p>
                        </div>
                    ))
                ) : (
                    <p>No hay fotos de perfil disponibles.</p>
                )}
            </div>
        </div>
    );
};

export default ProfilePhotoGallery;
