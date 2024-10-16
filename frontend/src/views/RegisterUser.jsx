import React, { useState, useEffect } from 'react';
import './styles/RegisterUser.css';
const apiUrl = import.meta.env.VITE_API_URL;

const SendData = async (username, email, Contrasena, ConfirmarContrasena) => {
  try {
    const response = await fetch(`${apiUrl}/users/createUser`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username,
        email,
        Contrasena,
        ConfirmarContrasena,
      }),
    });
    const data = await response.json();
    if (response.ok) {
      console.log('Registro exitoso:', data);
      window.location.href = '/';
    } else {
      console.error('Error al registrar:', data);
    }
  } catch (error) {
    console.log('Error en el fetch:', error);
  }
};

const RegisterUser = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    document.body.classList.add("custom-background-register");

    return () => {
      // Remueve la clase cuando se desmonta el componente
      document.body.classList.remove("custom-background-register");
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Aquí manejarías el envío del formulario
    if (password !== confirmPassword) {
      alert("Las contraseñas no coinciden");
    } else {
      console.log("Enviando datos:", username, email, password, confirmPassword);
      SendData(username, email, password, confirmPassword);
    }
  };

  return (
    <div className="register-container">
      <div className="logo-placeholder">
        <img src="https://cdn.worldvectorlogo.com/logos/pokemon-23.svg" alt="Pokemon Logo" />
      </div>
      <h2>Regístrate</h2>
      <form className="signup-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Nombre de usuario"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="email"
          placeholder="Correo electrónico"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Confirmar contraseña"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <button type="submit" className="continue-btn">Continuar</button>
      </form>
      <footer>
        <p className='custom-p'>©2024 Pokémon. Nintendo/Creatures Inc./GAME FREAK inc. TM, ®Nintendo.</p>
        <p>Este sitio está protegido por reCAPTCHA y se aplica en <a href="https://policies.google.com/privacy">Política de Privacidad</a> y <a href="https://policies.google.com/terms">Condiciones del Servicio</a>.</p>
      </footer>
    </div>
  );
};

export default RegisterUser;
