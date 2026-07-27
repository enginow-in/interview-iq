import genToken from "../config/token.js"
import { CSRF_COOKIE } from "../middlewares/csrf.js"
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
        let token = await genToken(user._id)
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

/**
 * Hand the client its CSRF token.
 *
 * ensureCsrfCookie has already set the cookie by the time this runs; this
 * returns the value in the body so the client can attach it as a header
 * without depending on cookie parsing in the browser.
 */
export const getCsrfToken = async (req,res) => {
    try {
        return res.status(200).json({csrfToken: req.cookies?.[CSRF_COOKIE] || null})
    } catch (error) {
        return res.status(500).json({message:`csrf token error ${error}`})
    }
}

export const logOut = async (req,res) => {
    try {
        await res.clearCookie("token")
        return res.status(200).json({message:"LogOut Successfully"})
    } catch (error) {
         return res.status(500).json({message:`Logout error ${error}`})
    }
    
}