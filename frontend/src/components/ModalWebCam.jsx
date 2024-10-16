import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import './styles/ModalWebCam.css'; // Crea este archivo para los estilos del modal

const ModalWebCam = ({ isOpen, onClose, onCapture }) => {
  const webcamRef = useRef(null);

  // Configuración de la cámara
  const videoConstraints = {
    width: 500,
    height: 300,
    facingMode: 'user',
  };

  // Captura la imagen y la convierte a base64
  const capture = useCallback(() => {
    const imageSrc = webcamRef.current.getScreenshot(); // Captura la imagen
    onCapture(imageSrc); // Llama la función de captura que se pasa como prop
    onClose(); // Cierra el modal
  }, [webcamRef, onCapture, onClose]);

  if (!isOpen) return null; // Si no está abierto, no mostrar nada

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Captura de Fotografía</h2>
        <Webcam
          audio={false}
          ref={webcamRef}
          screenshotFormat="image/jpeg"
          videoConstraints={videoConstraints}
        />
        <div className="modal-buttons">
          <button onClick={capture} className="capture-btn">Capturar</button>
          <button onClick={onClose} className="close-btn">Cancelar</button>
        </div>
      </div>
    </div>
  );
};

export default ModalWebCam;
