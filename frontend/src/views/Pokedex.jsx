import React, { useState } from "react";
import Navbar from "../components/Navbar";
import { CiSearch } from "react-icons/ci";
import './styles/Pokedex.css';

const Pokedex = () => {
    const [searchTerm, setSearchTerm] = useState("");

    const handleSearch = () => {
        // Aquí puedes manejar la búsqueda cuando el usuario haga clic en el botón o presione enter.
        console.log("Buscando:", searchTerm);
    };

    return (
        <>
            <div className="search-container">

            <Navbar selected="Pokedex" />
                <h2>Pokédex</h2>
                <div className="search-box">
                    <label htmlFor="pokemon-search">Nombre o número</label>
                    <input
                        type="text"
                        id="pokemon-search"
                        className="search-input"
                        placeholder="Ingresa un nombre o número"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    />
                    <button className="search-button" onClick={handleSearch}>
                        <CiSearch />
                    </button>
                </div>
                <div className="info-box">
                    Busca un Pokémon por su nombre o usando su número de la Pokédex Nacional.
                </div>
            </div>
        </>
    );
};

export default Pokedex;
