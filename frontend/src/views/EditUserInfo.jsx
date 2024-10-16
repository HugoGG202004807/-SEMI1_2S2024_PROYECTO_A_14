import React, { useState, useEffect } from 'react';
import './styles/EditUserInfo.css';
const apiUrl = import.meta.env.VITE_API_URL;

const EditUserInfo = () => {
  const userId = localStorage.getItem('id');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profileImage, setProfileImage] = useState(''); // Para almacenar la imagen convertida en base64
  const [currentProfileImage, setCurrentProfileImage] = useState(''); // Para almacenar la imagen actual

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
          setEmail(data.email);
          setUsername(data.username);
          setCurrentProfileImage(data.profile_image); // Establecer la imagen actual
        })
        .catch(error => {
          console.error('Error al obtener los datos del usuario:', error);
        });
    }
  }, [userId]);*/

  // Función para convertir imagen a base64
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result); // Establecer la imagen en base64
      };
      reader.readAsDataURL(file); // Convertir la imagen a base64
    }
  };

  const handleSaveChanges = () => {
    const data = {
      userId: userId,
      newUsername: username,
      newEmail: email,
      newProfileImage: profileImage, // Enviar imagen en base64
      password: password,
    };

    fetch(`${apiUrl}/users/updateUser`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data), // Enviar datos como JSON
    })
      .then(response => response.json())
      .then(data => {
        console.log('Success:', data);
        alert('Cambios guardados correctamente');
      })
      .catch(error => {
        console.error('Error:', error);
        alert('Error al guardar los cambios');
      });
  };

  return (
    <div className="edit-user-container">
      <div className="edit-user-box">
        <h2>Información personal</h2>
        <div className="form-content">
          <div className="profile-section">
            <img
              src={currentProfileImage || 'https://w7.pngwing.com/pngs/81/570/png-transparent-profile-logo-computer-icons-user-user-blue-heroes-logo-thumbnail.png'}
              alt="Foto de Perfil"
              className="profile-image"
            />
            <label htmlFor="fotoPerfil">Foto de Perfil:</label>
            <input
              type="file"
              id="fotoPerfil"
              accept="image/*"
              onChange={handleImageChange} // Manejador para convertir la imagen a base64
            />
          </div>

          {/* Sección del formulario */}
          <div className="form-section">
            <label>Nombre de usuario</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />

            <label>Correo electrónico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <label>Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button className="save-btn" onClick={handleSaveChanges}>Guardar cambios</button>
            <a href='/configuracion'>
              <button className="cancel-btn">Cancelar</button>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditUserInfo;
