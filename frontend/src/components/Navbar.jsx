import React, { useState } from "react";
import { useNavigate } from "react-router-dom"; // Importa el hook useNavigate
import { CgPokemon } from "react-icons/cg";
import { MdSettingsSuggest } from "react-icons/md";
import { PiStarThin } from "react-icons/pi";
import { MdOutlineFavorite } from "react-icons/md";
import { RiLogoutBoxRFill } from "react-icons/ri";
import "./styles/Navbar.css"; // El archivo CSS para la barra de navegación

function Navbar({ selected }) {
    const [active, setActive] = useState(selected);
    const navigate = useNavigate(); // Hook para navegar a diferentes rutas

    const handleNavClick = (item, path) => {
        setActive(item);
        navigate(path); // Redirigir a la ruta correspondiente
    };

    return (
        <nav className="navbar">
            <ul>
                <li className={active === "Inicio" ? "active" : ""} onClick={() => handleNavClick("Inicio", "/home")}>
                    <PiStarThin size={50} color="black" />
                    <span>Inicio</span>
                </li>
                <li className={active === "Pokedex" ? "active" : ""} onClick={() => handleNavClick("Pokedex", "/pokedex")}>
                  
                        <CgPokemon size={50} color="red" />
          
                    <span>Pokédex</span>
                </li>
                <li className={active === "Favoritos" ? "active" : ""} onClick={() => handleNavClick("Favoritos", "/favoritos")}>
                  
                        <MdOutlineFavorite size={50} color="red" />
                 
                    <span>Cartas Favoritas</span>
                </li>
                <li className={active === "Configuracion" ? "active" : ""} onClick={() => handleNavClick("Configuracion", "/configuracion")}>
                    <div style={{ backgroundColor: "black   ", borderRadius: "20%" }}>
                        <MdSettingsSuggest size={50} color="yellow" />
                    </div>
                    <span>Configuraciones</span>
                </li>
                <li className={active === "salir" ? "active" : ""} onClick={() => handleNavClick("salir", "/logout")}>
                    <RiLogoutBoxRFill size={50} color="Black" />
                    <span>Cerrar Sesion</span>
                </li>
            </ul>
        </nav>
    );
}

export default Navbar;
