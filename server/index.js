import express from "express"
import dotenv from "dotenv"

// dotenv.config() MUST run before any other imports that read process.env.
// In ESM, all import statements are hoisted and evaluated before the module body,
// so placing dotenv.config() after imports means process.env is empty when
// downstream modules (cors config, routes) first read environment variables.
dotenv.config()

import connectDb from "./config/connectDb.js"
import cookieParser from "cookie-parser"
import cors from "cors"
import authRouter from "./routes/auth.route.js"
import userRouter from "./routes/user.route.js"
import interviewRouter from "./routes/interview.route.js"
import paymentRouter from "./routes/payment.route.js"

const app = express()

app.use(cors({
    // Load the allowed client origin from the environment so staging and production
    // deployments are not blocked by CORS. Falls back to localhost for local dev.
    // Set CLIENT_URL in your .env file for any non-localhost deployment.
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}))

app.use(express.json())
app.use(cookieParser())

app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview", interviewRouter)
app.use("/api/payment", paymentRouter)

const PORT = process.env.PORT || 6000
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
    connectDb()
})
