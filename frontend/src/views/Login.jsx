import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './styles/Login.css';
import ModalWebCam from '../components/ModalWebCam';
const apiUrl = import.meta.env.VITE_API_URL;

const sendUser = async (email, password, faceImage) => {
  try {
    const response = await fetch(`${apiUrl}/users/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ emailOrUsername: email, Contrasena: password, faceImage: faceImage }),
    });
    const data = await response.json();
    if (response.ok) {
      localStorage.setItem('id', data.user.id)
      localStorage.setItem('username', data.user.username);
      return data;
    }
    else {
      console.error('Error al loguear:', data.message || 'Credenciales incorrectas');
      return null;
    }
  } catch (error) {
    console.log('Error en el fetch:', error);
    return null;
  }
}


const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false); // Estado del modal
  const [capturedImage, setCapturedImage] = useState(''); // Imagen capturada en Base64
  const navigate = useNavigate();
  const images = [
    'url(../dist/fondo1.jpg)',
    'url(../dist/fondo2.jpg)',
    'url(../dist/fondo3.jpg)',
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const loginData = await loginUser(formData.email, formData.password, formData.faceImage);
    if (loginData) {
      navigate('/home', { state: { user: loginData.user } });
    } else {
      setError('Credenciales incorrectas, por favor verifica e intenta nuevamente.');
    }
  };
  const handleFacialRecognition = () => {
    setIsModalOpen(true); // Abre el modal
  };

  const handleCapture = (imageBase64) => {
    setCapturedImage(imageBase64); // Almacena la imagen en Base64
    handleInputChange({ target: { name: 'faceImage', value: imageBase64 } }); // Actualiza el estado del formulario
  };

  const colors = ['#430b68', '#00FF00', '#e41f60'];
  useEffect(() => {
    let index = 0;
    const logoElement = document.querySelector('.logo-placeholder');
    const changeBackgroundImage = () => {
      document.body.style.backgroundImage = images[index];
      document.body.style.backgroundSize = 'cover';
      if (logoElement) {
        logoElement.style.backgroundColor = colors[index];
      }
      index = (index + 1) % images.length;
    };

    const intervalId = setInterval(changeBackgroundImage, 5000); // Cambia cada 5 segundos (5000 ms)

    return () => clearInterval(intervalId); // Limpia el intervalo cuando se desmonte el componente
  }, []);

  return (
    <div>
      <div className="login-container">
        <div className="logo-placeholder">
          <img
            src="../dist/pokemon.svg"
            alt="Pokemon Logo"
            className="pokemon-logo"
          />
        </div>
        <h2>Inicia sesión en tu cuenta del Club de Entrenadores Pokémon</h2>
        <form className="login-form" onSubmit={handleSubmit}>
          <input
            type="email"
            id="email"
            name="email"
            onChange={handleInputChange}
            placeholder="Nombre de usuario o Correo electrónico"
            required
          />
          <div className="password-container">
            <input
              type="password"
              id="password"
              name="password"
              onChange={handleInputChange}
              placeholder="Ingrese su contraseña"
              required
            />
          </div>
          <button type="submit" className="login-btn">Iniciar sesión</button>
        </form>
        <div className="create-account">
          <button
            className="facial-recognition-btn"
            type="button"
            onClick={handleFacialRecognition}
          >Reconocimiento Facial</button>
          {error && <p style={{ color: 'red' }}>{error}</p>}
          <p className="custom-p">
            ¿No tienes una cuenta? <a href="/registrar ">Regístrate aquí.</a>
          </p>
        </div>
        <footer>
          <p className="custom-p">©1995 - 2024 Pokémon. Nintendo/Creatures Inc./GAME FREAK inc. TM, ®Nintendo.</p>
        </footer>
      </div>
      <ModalWebCam
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCapture={handleCapture}
      />
    </div>
  );
};

export default Login;
