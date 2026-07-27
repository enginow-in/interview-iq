import jwt from "jsonwebtoken"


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
        req.userId = verifyToken.userId

        next()
   

    } catch (error) {
        // Logged, not returned: the raw error names the JWT library and its
        // failure mode ("JsonWebTokenError: jwt malformed", "TokenExpiredError").
        console.error("isAuth error:", error)
        return res.status(500).json({message:"Authentication failed"})
    }
    
}

export default isAuth