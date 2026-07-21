import genToken from "../config/token.js"
import User from "../models/user.model.js"
import { hashPassword, verifyPassword } from "../config/password.js"

const setAuthCookie = async (res, userId) => {
    const token = await genToken(userId)
    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
    })
}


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
        await setAuthCookie(res, user._id)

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

export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body
        if (!name?.trim() || !email?.trim() || !password || password.length < 8) {
            return res.status(400).json({ message: "Name, email, and a password of at least 8 characters are required." })
        }
        const normalizedEmail = email.trim().toLowerCase()
        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(409).json({ message: "An account with this email already exists." })
        }
        const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash: await hashPassword(password), authProvider: "password" })
        await setAuthCookie(res, user._id)
        return res.status(201).json(user)
    } catch (error) {
        return res.status(500).json({ message: `Registration error ${error.message}` })
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body
        const user = await User.findOne({ email: email?.trim().toLowerCase() }).select("+passwordHash")
        if (!user || !user.passwordHash || !(await verifyPassword(password || "", user.passwordHash))) {
            return res.status(401).json({ message: "Invalid email or password." })
        }
        await setAuthCookie(res, user._id)
        user.passwordHash = undefined
        return res.status(200).json(user)
    } catch (error) {
        return res.status(500).json({ message: `Login error ${error.message}` })
    }
}

export const oauthAuth = async (req, res) => {
    try {
        const { name, email, provider } = req.body
        if (!name || !email || !["google", "github"].includes(provider)) {
            return res.status(400).json({ message: "A valid OAuth profile is required." })
        }
        let user = await User.findOne({ email: email.trim().toLowerCase() })
        if (!user) user = await User.create({ name, email: email.trim().toLowerCase(), authProvider: provider })
        await setAuthCookie(res, user._id)
        return res.status(200).json(user)
    } catch (error) {
        return res.status(500).json({ message: `OAuth error ${error.message}` })
    }
}
