import React, { useState, useEffect, useRef } from "react";
import './styles/FacialRecognition.css'; // Importamos el CSS personalizado
const apiUrl = import.meta.env.VITE_API_URL;

const FacialRecognition = () => {
  const userId = localStorage.getItem('id');
  const [currentProfileImage, setCurrentProfileImage] = useState('');
  const [useFacialRecognition, setUseFacialRecognition] = useState(true);
  const [enableFacialRecognition, setEnableFacialRecognition] = useState(0);
  const [password, setPassword] = useState(''); // Añadimos un estado para la contraseña
  const fileInputRef = useRef(null);

  useEffect(() => {
    document.body.classList.add("custom-background-register");

    return () => {
      // Remueve la clase cuando se desmonta el componente
      document.body.classList.remove("custom-background-register");
    };
  }, []);

  /*useEffect(() => {
    if (!userId || userId === 'undefined' || userId === null || userId === '') {
      console.log('Redirigiendo a login porque user no es válido');
      window.location.href = '/';
    } else {
      fetch(`${apiUrl}/users/${userId}`)
        .then(response => response.json())
        .then(data => {
          setCurrentProfileImage(data.face_recognition_image); // Establecer la imagen actual
          setEnableFacialRecognition(data.is_face_recognition_enabled); // 1: habilitado, 0: deshabilitado
          setUseFacialRecognition(data.is_face_recognition_enabled === 1); // Configurar el valor inicial del interruptor
        })
        .catch(error => {
          console.error('Error al obtener los datos del usuario:', error);
        });
    }
  }, [userId]);*/

  // Función para manejar el cambio de imagen (cuando el usuario selecciona una nueva imagen)
  const handleImageChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCurrentProfileImage(reader.result); // Aquí convertimos la imagen a base64
      };
      reader.readAsDataURL(file); // Convierte la imagen seleccionada a base64
    }
  };

  // Función para simular el clic en el campo de archivo
  const handleClickModifyImage = () => {
    fileInputRef.current.click(); // Simulamos el clic en el campo <input type="file">
  };

  // Función para manejar el cambio de estado del interruptor
  const handleToggle = () => {
    setUseFacialRecognition(!useFacialRecognition);
  };

  // Función para configurar el reconocimiento facial
  const recognitionConfig = async () => {
    try {
      const response = await fetch(`${apiUrl}/users/recognitionConfig`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: userId, faceImage: currentProfileImage, password: password }),
      });
      const data = await response.json();
      if (response.ok) {
        alert(data.message);
      } else {
        console.error('Error al configurar el reconocimiento facial:', data.error || 'Error desconocido');
        return null;
      }
    } catch (error) {
      console.log('Error en el fetch:', error);
      return null;
    }
  };

  const deactivateRecognition = async () => {
    try {
      const response = await fetch(`${apiUrl}/users/deactivateRecognition`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: userId, password: password }),
      });
      const data = await response.json();
      if (response.ok) {
        alert(data.message);
      } else {
        console.error('Error al configurar el reconocimiento facial:', data.error || 'Error desconocido');
        return null;
      }
    } catch (error) {
      console.log('Error en el fetch:', error);
      return null;
    }
  };

  // Función para manejar el clic en "Guardar cambios"
  const handleSaveChanges = () => {
    if (useFacialRecognition) {
      recognitionConfig();
    } else {
      deactivateRecognition();
    }
  };

  return (
    <div className="facial-recognition-container">
      <div className="facial-recognition-box">
        <div className="content-wrapper">
          <div className="profile-section">
            <img
              className="profile-image"
              src={currentProfileImage || 'https://w7.pngwing.com/pngs/81/570/png-transparent-profile-logo-computer-icons-user-user-blue-heroes-logo-thumbnail.png'}
              alt="Fotografía clave actual"
            />
            <label>Fotografía clave actual</label>
          </div>
          <div className="form-section">
            <h2>Reconocimiento facial</h2>

            <div className="switch-section">
              <label>Uso de reconocimiento facial para autenticarse</label>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={useFacialRecognition}
                  onChange={handleToggle} // Habilitar cambio del interruptor
                />
                <span className="slider"></span>
              </label>
            </div>

            <button className="select-image-btn" onClick={handleClickModifyImage}>
              Modificar fotografía clave
            </button>

            {/* Campo oculto para seleccionar el archivo */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              style={{ display: 'none' }} // Ocultamos el input
              onChange={handleImageChange} // Manejamos la nueva imagen seleccionada
            />

            <input
              type="password"
              placeholder="Contraseña"
              className="password-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)} // Guardamos el valor de la contraseña
            />

            <button className="save-btn" onClick={handleSaveChanges}>
              Guardar cambios
            </button>
            <a href='/configuracion'>
              <button className="cancel-btn">Cancelar</button>
            </a>

          </div>
        </div>
      </div>
    </div>
  );
};

export default FacialRecognition;
