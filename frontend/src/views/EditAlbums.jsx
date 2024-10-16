import React, {useState, useEffect } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './styles/EditAlbums.css'; // Asegúrate de crear este archivo CSS
const apiUrl = import.meta.env.VITE_API_URL; // URL de la API

const EditAlbums = () => {
  const userId=localStorage.getItem('id');

  if (!userId || userId === 'undefined' || userId === null || userId === '') {
    console.log('Redirigiendo a login porque user no es válido');
    window.location.href = '/';
  }
  const [albumName, setAlbumName] = useState('');
  const [selectedAlbumToDelete, setSelectedAlbumToDelete] = useState('');
  const [selectedAlbumToModify, setSelectedAlbumToModify] = useState('');
  const [newAlbumName, setNewAlbumName] = useState('');
  const [albums, setAlbums] = useState([]); 

  useEffect(() => {
    getAlbums();
  }, []);

  const getAlbums = async () => {
    try {
        const response = await fetch(`${apiUrl}/albums/getAlbum/${userId}`);
        const albumsData = await response.json();
        setAlbums(albumsData); 
        setSelectedAlbumToDelete(albumsData.length > 0 ? albumsData[0].album_id : '');
        setSelectedAlbumToModify(albumsData.length > 0 ? albumsData[0].album_id : '');
    } catch (error) {
      toast.error("Error al cargar los álbumes");
      console.error('Error al obtener los álbumes:', error);
    }
  };


  const handleCreateAlbum = () => {
    if (!albumName || albumName == '') {
      toast.warn('Por favor ingrese nombre al albúm nuevo');
      console.log('No name for album')
      return;
    }

    const payload = {
      userId: userId,
      albumName: albumName,
    };
    
    fetch(`${apiUrl}/albums/createAlbum/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    .then(response => response.json())
    .then(data => {
      if(data.error)
      toast.error(data.error);
      else{
        toast.success('Album "'+ albumName + '" creado');
        setAlbumName('')
        getAlbums();
      }
    })
    .catch(error => {
      console.error('Error al crear album:', error);
      toast.error('Hubo un error al crear album');
    });
  };

  const handleDeleteAlbum = () => {
    if (!selectedAlbumToDelete ) {
      toast.warn('Por favor seleccione albúm' );
      console.log('No album to delete')
      return;
    }
    const payload = {
      id: selectedAlbumToDelete,
    };
    fetch(`${apiUrl}/albums/deleteAlbum/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    .then(response => response.json())
    .then(data => {
        toast.success('Album eliminado');
        getAlbums();
    })
    .catch(error => {
      console.error('Error al eliminar album:', error);
      toast.error('Hubo un error al eliminar album');
    });
  };

  const handleRenameAlbum = () => {
    if (!newAlbumName || newAlbumName == '') {
      toast.warn('Por favor ingrese nuevo nombre del album');
      console.log('No name for album')
      return;
    }

    const payload = {
      id: selectedAlbumToModify,
      album_name: newAlbumName,
    };
    
    fetch(`${apiUrl}/albums/updateAlbum/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    .then(response => response.json())
    .then(data => {
      if(data.error)
      toast.error(data.error);
      else{
        toast.success('Album "'+ newAlbumName + '" renombrado');
        setNewAlbumName('')
        getAlbums();
      }
    })
    .catch(error => {
      console.error('Error al renombrar album:', error);
      toast.error('Hubo un error al renombrar album');
    });
  };

  const handleBack = () => {
    //alert("Regresar");
  };

  return (

    <div className="edit-albums-container">
      <h1>PhotoBucket</h1>
      <div className="edit-albums-box">
        <div className="header-section">
          <h2>Editar álbumes</h2>
          <a href='/home'>
            <button className="back-btn" onClick={handleBack}>Regresar</button>
          </a>

        </div>

        <div className="create-section">
          
          <input
            type="text"
            placeholder="Nombre del álbum"
            value={albumName}
            onChange={(e) => setAlbumName(e.target.value)}
            className="album-input"
          />
          <label>Nombre del álbum</label>
          <button className="action-btn" onClick={handleCreateAlbum}>Crear Álbum</button>
        </div>

        <hr />

        <div className="delete-section">
          <label>Seleccione el álbum eliminar</label>
          <select
              value={selectedAlbumToDelete}
              onChange={(e) => setSelectedAlbumToDelete(e.target.value)}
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
          <button className="action-btn" onClick={handleDeleteAlbum}>Eliminar</button>
        </div>

        <hr />

        <div className="modify-section">
          <div>
          <label>Seleccione el álbum a modificar</label>
          <select
              value={selectedAlbumToModify}
              onChange={(e) => setSelectedAlbumToModify(e.target.value)}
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
          </div>
          <div>
          <input
            type="text"
            placeholder="Nuevo nombre del álbum"
            value={newAlbumName}
            onChange={(e) => setNewAlbumName(e.target.value)}
            className="album-input"
          />
          </div>
          <div>
          <button className="action-btn" onClick={handleRenameAlbum}>Renombrar</button>
          </div>
        </div>
      </div>
            <ToastContainer position="top-right" autoClose={5000} />
    </div>
  );
};

export default EditAlbums;
