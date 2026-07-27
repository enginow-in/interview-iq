import jwt from "jsonwebtoken"
import genToken from "../config/token.js"
import User from "../models/user.model.js"


export const googleAuth = async (req,res) => {
    try {
        const {name , email} = req.body
        let user = await User.findOne({email})
        if(!user){
            user = await User.create({
                name , 
                email
            })
        }
        let token = await genToken(user._id , user.tokenVersion)
        res.cookie("token" , token , {
            http:true,
            secure:false,
            sameSite:"strict",
            maxAge:7 * 24 * 60 * 60 * 1000
        })

        return res.status(200).json(user)



    } catch (error) {
        return res.status(500).json({message:`Google auth error ${error}`})
    }
    
}

export const logOut = async (req,res) => {
    try {
        // Clearing the browser's copy of the cookie does not stop a token that
        // has already been copied elsewhere. Bumping tokenVersion invalidates
        // every token issued to this user, so the session genuinely ends.
        const {token} = req.cookies

        if(token){
            try {
                const payload = jwt.verify(token , process.env.JWT_SECRET)
                await User.findByIdAndUpdate(payload.userId , {$inc:{tokenVersion:1}})
            } catch (tokenError) {
                // An expired or malformed token has nothing left to revoke.
                // Fall through and clear the cookie anyway.
                console.error("logout could not revoke token:", tokenError.message)
            }
        }

        res.clearCookie("token")
        return res.status(200).json({message:"LogOut Successfully"})
    } catch (error) {
         return res.status(500).json({message:`Logout error ${error}`})
    }

}