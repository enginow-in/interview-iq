import express from "express"
import { getCsrfToken, googleAuth, logOut } from "../controllers/auth.controller.js"

const authRouter = express.Router()


authRouter.post("/google",googleAuth)
// POST, not GET: logout changes state, so it must not be triggerable by a
// bare <img src="..."> or a prefetch.
authRouter.post("/logout",logOut)
authRouter.get("/csrf-token",getCsrfToken)


export default authRouter