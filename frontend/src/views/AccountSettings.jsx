import React from 'react';
import './styles/AccountSettings.css'; // Archivo CSS para los estilos
import Navbar from '../components/Navbar';

const AccountSettings = () => {
  /*const userId = localStorage.getItem('id');
  if (!userId || userId === 'undefined' || userId === null || userId === '') {
    console.log('Redirigiendo a login porque user no es válido');
    window.location.href = '/';
  }*/
  
  return (
    <div className="container">
      <Navbar selected={"Configuracion"} />
      <div className="content">
        <div className="settings-box">
          <div className="buttons-section">
            <a href='/editarPerfil'>
              <button>Editar Información Personal</button>
            </a>
            <a href='/reconocimientoFacial'>
              <button>Configurar Reconocimiento Facial</button>
            </a>
            <a href='/eliminarCuenta'> 
              <button>Eliminar Cuenta</button>
            </a>

          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountSettings;
