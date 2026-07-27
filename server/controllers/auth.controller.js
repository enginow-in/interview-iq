import genToken from "../config/token.js"
import User from "../models/user.model.js"
import { cookieOptions, SESSION_MAX_AGE } from "../config/cookieOptions.js"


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
            ...cookieOptions,
            maxAge:SESSION_MAX_AGE
        })

        return res.status(200).json(user)



    } catch (error) {
        return res.status(500).json({message:`Google auth error ${error}`})
    }
    
}

export const logOut = async (req,res) => {
    try {
        // Must match the attributes the cookie was set with, or the browser
        // keeps it and the session survives logout for the full maxAge.
        res.clearCookie("token" , cookieOptions)
        return res.status(200).json({message:"LogOut Successfully"})
    } catch (error) {
         return res.status(500).json({message:`Logout error ${error}`})
    }
    
}