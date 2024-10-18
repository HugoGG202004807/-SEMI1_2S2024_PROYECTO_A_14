import { Router } from "express";
import {
   getImageText, getImageDetails, createAlbum,addImageToAlbum,getProfileImages,getAlbums, deleteAlbumAndImages, updateAlbumName,getImagesFromAlbum,deleteImageFromAlbum
} from "../controllers/albums.controller.js";

const router = Router();

router.post("/albums/createAlbum", createAlbum);
router.get("/albums/getAlbum/:id", getAlbums);
router.post("/albums/addImage",addImageToAlbum);
router.get("/albums/getProfilePictures/:id",getProfileImages);
router.post("/albums/deleteAlbum",deleteAlbumAndImages);
router.post("/albums/updateAlbum",updateAlbumName);
router.get("/albums/getAlbumImages/:id",getImagesFromAlbum);
router.post("/albums/deleteImage",deleteImageFromAlbum);
router.post("/albums/getImageDetail",getImageDetails);
router.post("/albums/getImageText",getImageText);


export default router;