import jwt from "jsonwebtoken"

const TOKEN_EXPIRY = "7d"

/**
 * Resolve the signing secret, failing loudly when it is missing.
 *
 * jwt.sign throws when JWT_SECRET is absent, and a missing .env or a typo'd
 * variable name is otherwise silent. Surfacing this as a clear, named error is
 * far easier to diagnose than a server that accepts logins and hands back
 * unusable tokens.
 */
const getSecret = () => {
    const secret = process.env.JWT_SECRET

    if (!secret || !secret.trim()) {
        throw new Error(
            "JWT_SECRET is missing or empty. Set it in server/.env (see server/.env.example)."
        )
    }

    return secret
}

/**
 * Sign a session token for the given user id.
 *
 * Errors are deliberately not caught here. A signing failure means no valid
 * session can be created, and the caller has to be able to tell that apart
 * from a successful login.
 *
 * @param {string} userId MongoDB ObjectId of the user
 * @returns {string} signed JWT, valid for 7 days
 * @throws {Error} when JWT_SECRET is unset, or when signing fails
 */
const genToken = (userId) => {
    return jwt.sign({ userId }, getSecret(), { expiresIn: TOKEN_EXPIRY })
}

export default genToken
