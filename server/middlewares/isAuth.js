import jwt from "jsonwebtoken"
import User from "../models/user.model.js"


const isAuth = async (req,res,next) => {
    try {
        let {token} = req.cookies

        if(!token){
            return res.status(401).json({message:"Authentication required"})
        }
        const verifyToken = jwt.verify(token , process.env.JWT_SECRET)
        
        if(!verifyToken){
            return res.status(401).json({message:"Invalid authentication token"})
        }
        const user = await User.findById(verifyToken.userId)
        if (!user) {
            return res.status(401).json({message:"Authenticated user no longer exists"})
        }
        req.userId = user._id
        req.user = user

        next()
   

    } catch (error) {
        return res.status(401).json({message:"Invalid authentication token"})
    }
    
}

export default isAuth
