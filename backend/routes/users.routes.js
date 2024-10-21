import { Router } from "express";
import {
  login,createUser,updateUserProfile,getUserById,activateOrUpdateFaceRecognition,deactivateFaceRecognition,deleteUserAccount
} from "../controllers/users.controller.js";

const router = Router();

router.post("/users/login", login);
router.post("/users/createUser", createUser);
router.post("/users/updateUser", updateUserProfile);
router.get("/users/:id", getUserById);
router.post("/users/recognitionConfig", activateOrUpdateFaceRecognition);
router.post("/users/deactivateRecognition", deactivateFaceRecognition);
router.post("/users/deleteUserAccount", deleteUserAccount);
export default router;