import React, { useState } from 'react';
import './styles/ExtractText.css';

const apiUrl = import.meta.env.VITE_API_URL; // URL de la API
const ExtractText = () => {
  const userId = localStorage.getItem('id');

  if (!userId || userId === 'undefined' || userId === null || userId === '') {
    console.log('Redirigiendo a login porque user no es válido');
    window.location.href = '/';
  }

  const [imageFile, setImageFile] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFileChange = (event) => {
    setImageFile(event.target.files[0]);
  };

  const handleExtractText = () => {
    if (!imageFile) {
      alert('Por favor seleccione una imagen');
      return;
    }

    setLoading(true);
    const reader = new FileReader();

    reader.onloadend = () => {
      const base64Image = reader.result.split(',')[1]; // Extraemos solo la parte base64

      const payload = {
        Foto: base64Image
      };

      // Enviar la imagen al endpoint
      fetch(`${apiUrl}/albums/getImageText/`, {  // Cambia el URL por tu endpoint real
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })
        .then(response => response.json())
        .then(data => {
          setLoading(false);
          setExtractedText(data.text || ''); // Asume que el texto extraído se devuelve como 'text'
        })
        .catch(error => {
          setLoading(false);
          console.error('Error al extraer el texto:', error);
          alert('Hubo un error al extraer el texto');
        });
    };

    reader.readAsDataURL(imageFile); // Convertir la imagen a base64
  };

  return (
    <div className="extract-text-container">
      <h1>PhotoBucket</h1>
      <div className="extract-text-box">
        <h2 className="title">Extraer texto</h2>
        <a href="/home">
          <button className="back-btn">Regresar</button>
        </a>
        <div className="content">
          {/* Imagen de muestra y botón para seleccionar */}
          <div className="image-section">
            <div className="image-placeholder">
              {imageFile ? (
                <img
                  src={URL.createObjectURL(imageFile)}
                  alt="Vista previa de la imagen"
                  className="image-preview"
                />
              ) : (
                <img
                  src="https://cdn-icons-png.flaticon.com/512/1160/1160358.png"
                  alt="Vista previa de la imagen"
                  className="image-preview"
                />
              )}
            </div>
            <label className="">
              <input type="file" onChange={handleFileChange} />
            </label>
          </div>

          {/* Sección de texto extraído */}
          <div className="text-section">
            <label htmlFor="extracted-text">Texto extraído:</label>
            <textarea
              id="extracted-text"
              rows="6"
              value={extractedText}
              placeholder="Texto extraído de la imagen"
              readOnly
            />
            <button
              className="extract-text-btn"
              onClick={handleExtractText}
              disabled={loading}
            >
              {loading ? 'Extrayendo...' : 'Extraer texto'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExtractText;
