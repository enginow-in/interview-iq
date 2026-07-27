import jwt from "jsonwebtoken"

/**
 * Sign a session token for a user.
 *
 * tokenVersion is embedded so the token can be invalidated later: isAuth
 * compares it against the user's current value and rejects stale tokens.
 *
 * @param {string} userId MongoDB ObjectId of the user
 * @param {number} tokenVersion the user's current tokenVersion
 */
const genToken = async (userId , tokenVersion = 0) => {
    try {
        const token = jwt.sign({userId , tokenVersion} , process.env.JWT_SECRET , {expiresIn:"7d"})
return token
    } catch (error) {
        console.log(error)
    }

}

export default genToken