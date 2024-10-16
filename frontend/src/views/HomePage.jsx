import React, { useState, useEffect } from 'react';
import './styles/HomePage.css';
import Navbar from '../components/Navbar';
import PokeCard from '../components/PokemonCard';
const apiUrl = import.meta.env.VITE_API_URL;


const HomePage = () => {
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    document.body.classList.add("custom-background-home");
    return () => {
      document.body.classList.remove("custom-background-home");
    };
  }, []);

  /*const userId = localStorage.getItem('id');

  useEffect(() => {
    if (!userId || userId === 'undefined' || userId === null || userId === '') {
      console.log('Redirigiendo a login porque user no es válido');
      window.location.href = '/';
    } else {
      fetch(`${apiUrl}/users/${userId}`)
        .then(response => response.json())
        .then(data => {
          setUserData(data);
        })
        .catch(error => {
          console.error('Error al obtener los datos del usuario:', error);
        });
    }
  }, [userId]);*/

  const handleLogout = () => {
    //localStorage.removeItem('id');
    window.location.href = '/';
  };

  const [pokemon, setPokemon] = useState({
    name: "Bulbasaur",
    species: {
      name: "BulbaSaur",
    },
    weight: 136,
    sprites: {},
  });
  const [pokeID, setPokeID] = useState(1);
  useEffect(() => {
    fetch(`https://pokeapi.co/api/v2/pokemon/${pokeID}`).then((response) => {
      response.json().then((res) => {
        console.log(res);
        setPokemon(res);
      });
    });
  }, [pokeID]);

  const handleNext = function () {
    setPokeID((prev) => prev + 1);
  };
  const handlePrevious = function () {
    setPokeID((prev) => (prev > 1 ? prev - 1 : 1));
  };

  const handlePickRandom = function () {
    setPokeID(Math.floor(Math.random() * 1000) + 1);
  };

  return (
    <>
      <div className="container">
        <Navbar selected={"Inicio"}/>
        <div className="content">
          <div className="profile-section">
            <img
              src={userData?.profile_image || 'https://images-wixmp-ed30a86b8c4ca887773594c2.wixmp.com/f/49011faa-1dbf-474e-95f2-c6fc177460cf/ddjpj8s-435b94d9-4b59-4295-8e50-4b7d7e4d7946.png?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1cm46YXBwOjdlMGQxODg5ODIyNjQzNzNhNWYwZDQxNWVhMGQyNmUwIiwiaXNzIjoidXJuOmFwcDo3ZTBkMTg4OTgyMjY0MzczYTVmMGQ0MTVlYTBkMjZlMCIsIm9iaiI6W1t7InBhdGgiOiJcL2ZcLzQ5MDExZmFhLTFkYmYtNDc0ZS05NWYyLWM2ZmMxNzc0NjBjZlwvZGRqcGo4cy00MzViOTRkOS00YjU5LTQyOTUtOGU1MC00YjdkN2U0ZDc5NDYucG5nIn1dXSwiYXVkIjpbInVybjpzZXJ2aWNlOmZpbGUuZG93bmxvYWQiXX0.hJqffSNVVmLtcEFPvwERaCK9pKu7W6vdZkTCXDEHxpQ'}
              alt="Imagen de perfil"
              className="profile-image"
            />
            <div className="user-info">
              <p><strong>Maestro Pokemon:</strong> {userData?.username || "user"}</p>
            </div>
          </div>
          <div className="App">
            <PokeCard
              id={pokeID}
              pokemon={pokemon}
              handleNext={handleNext}
              handlePrevious={handlePrevious}
              handlePickRandom={handlePickRandom}
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default HomePage;
