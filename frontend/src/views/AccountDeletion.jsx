import React, { useState } from "react";
import './styles/AccountDeletion.css'; // Asegúrate de crear este archivo CSS
const apiUrl = import.meta.env.VITE_API_URL;
const AccountDeletion = () => {
  const userId=localStorage.getItem('id');
  const [password, setPassword] = useState('');

  if (!userId || userId === 'undefined' || userId === null || userId === '') {
    console.log('Redirigiendo a login porque user no es válido');
    window.location.href = '/';
  }

  const deleteUserAccount = async () => {
    try {
      const response = await fetch(`${apiUrl}/users/deleteUserAccount`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId, password }),
      });
      const data = await response.json();
      if (data.error) {
        alert(data.error);
      } else {
        alert('Su cuenta ha sido eliminada');
        localStorage.clear();
        window.location.href = '/';
      }
    } catch (error) {
      console.error('Error al eliminar la cuenta:', error);
    }
  }


  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
  };

  const handleDeleteAccount = () => {
    if (!password) {
      alert('Por favor, ingrese su contraseña');
      return;
    }
    deleteUserAccount();
  };

  return (
    <div className="account-deletion-container">
      <h1>PhotoBucket</h1>
      <div className="account-deletion-box">
        <h2>Eliminación de la cuenta</h2>
        <p>
          La eliminación de la cuenta es irreversible, si está seguro de realizar la acción, ingrese su contraseña para verificar su identidad.
        </p>
        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={handlePasswordChange}
          className="password-input"
        />
        <button className="delete-btn" onClick={handleDeleteAccount}>
          Eliminar Cuenta
        </button>
        <a href='/configuracion'>
          <button className="back-btn">
            Regresar
          </button>
        </a>

      </div>
    </div>
  );
};

export default AccountDeletion;
