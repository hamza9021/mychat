import { Router } from "express";
const userRouter = Router();
import {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
    getAllUsers,
} from "../Controllers/user.controllers.js";
import { upload } from "../Middlewares/multer.middleware.js";
import { verifyJWT } from "../Middlewares/auth.middleware.js";

userRouter
    .route("/register")
    .post(
        upload.fields([{ name: "profilePicture", maxCount: 1 }]),
        registerUser
    );

userRouter.route("/login").post(loginUser);
userRouter.route("/me").get(verifyJWT, getCurrentUser);
userRouter.route("/logout").post(verifyJWT, logoutUser);
userRouter.route("/all").get(verifyJWT, getAllUsers);

export { userRouter };
