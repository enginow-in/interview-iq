import jwt from "jsonwebtoken"
import User from "../models/user.model.js"


const isAuth = async (req,res,next) => {
    try {
        let {token} = req.cookies

        if(!token){
            return res.status(400).json({message:"user does not have a token"})
        }
        const verifyToken = jwt.verify(token , process.env.JWT_SECRET)

        if(!verifyToken){
            return res.status(400).json({message:"user does not have a valid token"})
        }

        // A valid signature is no longer sufficient on its own. The user is
        // loaded so the token can be checked against current server state,
        // which is what allows a session to be ended before it expires.
        const user = await User.findById(verifyToken.userId).select("tokenVersion")

        if(!user){
            // The account was deleted while this token was still in date.
            return res.status(401).json({message:"session is no longer valid"})
        }

        // Tokens issued before the user's tokenVersion was last incremented
        // (logout, sign-out-everywhere, an administrative cut-off) are stale.
        // Tokens signed before this field existed carry no tokenVersion, so
        // they are treated as version 0 and remain valid until they expire.
        const tokenVersion = verifyToken.tokenVersion ?? 0

        if(tokenVersion !== user.tokenVersion){
            return res.status(401).json({message:"session is no longer valid"})
        }

        req.userId = verifyToken.userId

        next()


    } catch (error) {
        return res.status(500).json({message:`isAuth error ${error}`})
    }

}

export default isAuth
