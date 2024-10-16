import React, { useState, useEffect } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './styles/UploadImage.css'; // Asegúrate de crear este archivo CSS

const apiUrl = import.meta.env.VITE_API_URL; // URL de la API

const UploadImage = () => {
  const userId=localStorage.getItem('id');

  if (!userId || userId === 'undefined' || userId === null || userId === '') {
    console.log('Redirigiendo a login porque user no es válido');
    window.location.href = '/';
  }
  const [imageName, setImageName] = useState('');
  const [imageDescription, setImageDescription] = useState('');
  const [selectedAlbum, setSelectedAlbum] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [albums, setAlbums] = useState([]); 
  const [loading, setLoading] = useState(false);

  const getAlbums = async () => {
    try {
        const response = await fetch(`${apiUrl}/albums/getAlbum/${userId}`);
        const albumsData = await response.json();
        setAlbums(albumsData); // Suponiendo que data es un array de álbumes [{album_id, album_name}, ...]
        setSelectedAlbum(albumsData.length > 0 ? albumsData[0].album_id : '');
    } catch (error) {
      toast.error("Error al cargar los álbumes");
      console.error('Error al obtener los álbumes:', error);
    }
  };
  useEffect(() => {
    getAlbums();
  }, []);
  const handleFileChange = (event) => {
    console.log("Se ejecutó esto")
    setImageFile(event.target.files[0]);
  };

  const handleUploadImage = () => {
    if (!imageFile) {
      toast.warn('Por favor seleccione una imagen');
      console.log('No imageFile selected')
      return;
    }
    if (!selectedAlbum) {
      toast.warn('Por favor seleccione un album');
      console.log('No album selected')
      return;
    }
    if (!imageName || imageName == '') {
      toast.warn('Por favor ingrese nombre para la imagen');
      console.log('No name')
      return;
    }
    setLoading(true);
    const reader = new FileReader();

    reader.onloadend = () => {
      const base64Image = reader.result.split(',')[1]; // Extraemos solo la parte base64

      const payload = {
        albumId: selectedAlbum,
        imageName: imageName,
        description: imageDescription,
        Foto: base64Image
      };

      fetch(`${apiUrl}/albums/addImage/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })
      .then(response => response.json())
      .then(data => {
        setLoading(false);
        toast.success('Imagen cargada exitosamente');
        handleCancel();
      })
      .catch(error => {
        setLoading(false);
        console.error('Error al subir la imagen:', error);
        toast.error('Hubo un error al subir la imagen');
      });
    };

    reader.readAsDataURL(imageFile);

  };

  const handleCancel = () => {
    setImageFile(null);
    setImageName('');
    setImageDescription('');
  };

  return (
    <div className="upload-image-container">
      <h1>PhotoBucket</h1>
      <div className="upload-image-box">
        <h2>Subir Imagen</h2>

        <div className="content-wrapper">
          {/* Sección de la imagen */}
          <div className="image-section">
            <div className="image-preview">
              {imageFile ? (
                <img
                  src={URL.createObjectURL(imageFile)}
                  alt="Imagen seleccionada"
                  className="preview-img"
                />
              ) : (
                <div className="placeholder-image">
                <img
                src="https://cdn-icons-png.flaticon.com/512/1160/1160358.png"
                alt="Vista previa de la imagen"
                className="image-preview"
                />
                </div>
              )}
            </div>
            <label className="select-btn">
              <input type="file" onChange={handleFileChange} />
              Seleccionar Imagen
            </label>
          </div>

          {/* Sección de detalles de la imagen */}
          <div className="details-section">
            <label>Nombre de la imagen</label>
            <input
              type="text"
              placeholder="Ingrese un nombre para la imagen"
              value={imageName}
              onChange={(e) => setImageName(e.target.value)}
              className="input-field"
            />

            <label>Descripción de la imagen</label>
            <input
              type="text"
              placeholder="Descripción de la imagen"
              value={imageDescription}
              onChange={(e) => setImageDescription(e.target.value)}
              className="input-field"
            />

            <label>Seleccione el álbum destino</label>
            <select
              value={selectedAlbum}
              onChange={(e) => setSelectedAlbum(e.target.value)}
              className="album-select"
            >
              {albums.length > 0 ? (
                albums.map(album => (
                  <option key={album.album_id} value={album.album_id}>
                    {album.album_name}
                  </option>
                ))
              ) : (
                <option value="">Cargando álbumes...</option>
              )}
            </select>
            <button className="upload-btn" onClick={handleUploadImage} disabled={loading}>
              {loading ? 'Cargando...' : 'Cargar Imagen'}
            </button>
            <a href="home">
              <button className="cancel-btn" onClick={handleCancel}>Cancelar</button>
            </a>

          </div>
        </div>
      </div>
      <ToastContainer position="top-right" autoClose={5000} />
    </div>
  );
};

export default UploadImage;
