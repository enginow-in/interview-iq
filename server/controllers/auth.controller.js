import genToken from "../config/token.js"
import User from "../models/user.model.js"


export const googleAuth = async (req,res) => {
    try {
        const {name , email} = req.body

        if(!name || !email){
            return res.status(400).json({message:"Name and email are required"})
        }

        let user = await User.findOne({email})
        if(!user){
            user = await User.create({
                name ,
                email
            })
        }

        // A failed signing is a failed login. Reporting it as one keeps the
        // client from rendering a signed-in state backed by no valid session.
        let token
        try {
            token = genToken(user._id)
        } catch (tokenError) {
            console.error("Failed to generate session token:", tokenError)
            return res.status(500).json({message:"Could not create a session. Please try again."})
        }

        if(!token || typeof token !== "string"){
            console.error("Session token generation returned no token")
            return res.status(500).json({message:"Could not create a session. Please try again."})
        }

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
        await res.clearCookie("token")
        return res.status(200).json({message:"LogOut Successfully"})
    } catch (error) {
         return res.status(500).json({message:`Logout error ${error}`})
    }
    
}