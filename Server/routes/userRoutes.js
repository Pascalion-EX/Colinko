import { Router } from "express";
import { getUserData, loginUser, registerUser, updateUserName } from "../controllers/userController.js";
import { authenticate } from "../middleware/auth.js";

const userRoutes = Router();

userRoutes.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

userRoutes.post("/register", registerUser);
userRoutes.post("/login", loginUser);
userRoutes.get("/me", authenticate, getUserData);
userRoutes.patch("/me/name", authenticate, updateUserName);

export default userRoutes;
