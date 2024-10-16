import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Login from '../views/Login';
import RegisterUser from '../views/RegisterUser';
import HomePage from '../views/HomePage';
import AccountSettings from '../views/AccountSettings';
import EditUserInfo from '../views/EditUserInfo';
import FacialRecognition from '../views/FacialRecognition';
import AccountDeletion from '../views/AccountDeletion';
import EditAlbums from '../views/EditAlbums';
import UploadImage from '../views/UploadImage';
import ExtractText from '../views/ExtractText';
import AlbumGallery from '../views/AlbumGallery';
import Pokedex from '../views/Pokedex';

const RoutesPath = () => {
	return (
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<Login />} />
				<Route path="/registrar" element={<RegisterUser />} />
				<Route path="/home" element={<HomePage />} />
				<Route path="/configuracion" element={<AccountSettings />} />
				<Route path="/editarPerfil" element={<EditUserInfo />} />
				<Route path="/reconocimientoFacial" element={<FacialRecognition />} />
				<Route path="/eliminarCuenta" element={<AccountDeletion />} />
				<Route path="/pokedex" element={<Pokedex />} />


				<Route path="/editarAlbum" element={<EditAlbums />} />
				<Route path="/subirImagen" element={<UploadImage />} />
				<Route path="/extraerTexto" element={<ExtractText />} />
				<Route path="/galeria" element={<AlbumGallery />} />

			</Routes>
		</BrowserRouter>
	);
};

export default RoutesPath;
