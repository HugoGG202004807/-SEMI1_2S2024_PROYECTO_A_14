import React from 'react';
import './styles/AlbumGallery.css';
import ProfilePhotoGallery from '../components/ProfilePhotoGallery';
import AlbumsGallery from '../components/AlbumsGallery';

const AlbumGallery = () => {
  const userId=localStorage.getItem('id');

  if (!userId || userId === 'undefined' || userId === null || userId === '') {
    console.log('Redirigiendo a login porque user no es válido');
    window.location.href = '/';
  }
  
  return (
    <div className="album-gallery-container">
      <h1>PhotoBucket</h1>
      <h2>Álbumes</h2>

      <ProfilePhotoGallery />

      <AlbumsGallery />
      <a href='/home'>
        <button className="back-btn">
          Regresar
        </button>
      </a>
    </div>
  );
};

export default AlbumGallery;
