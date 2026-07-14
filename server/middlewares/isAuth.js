import jwt from "jsonwebtoken"


const isAuth = async (req,res,next) => {
    try {
        let {token} = req.cookies

        if(!token){
            return res.status(401).json({message:"Unauthorized: no token provided"})
        }
        const verifyToken = jwt.verify(token , process.env.JWT_SECRET)
        
        if(!verifyToken){
            return res.status(401).json({message:"Unauthorized: invalid token"})
        }
        req.userId = verifyToken.userId

        next()
   


    } catch (error) {
        // Handle JWT-specific errors with 401 instead of 500
        if(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError"){
            return res.status(401).json({message:"Unauthorized: invalid or expired token"})
        }
        return res.status(500).json({message:`isAuth error ${error}`})
    }
    
}

export default isAuth