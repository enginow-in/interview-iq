import express from "express"
import dotenv from "dotenv"
import connectDb from "./config/connectDb.js"
import cookieParser from "cookie-parser"
dotenv.config()
import cors from "cors"
import authRouter from "./routes/auth.route.js"
import userRouter from "./routes/user.route.js"
import interviewRouter from "./routes/interview.route.js"
import paymentRouter from "./routes/payment.route.js"
import { JSON_BODY_LIMIT } from "./config/limits.js"

const app = express()
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}))

// Set explicitly rather than relying on the 100kb default, and sized against
// the resume extraction cap in config/limits.js so the two cannot drift apart.
app.use(express.json({ limit: JSON_BODY_LIMIT }))
app.use(cookieParser())

app.use("/api/auth" , authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview" , interviewRouter)
app.use("/api/payment" , paymentRouter)

// A body-parser rejection would otherwise fall through to Express's default
// handler and answer this JSON API with an HTML error page.
app.use((err , req , res , next) => {
    if (err?.type === "entity.too.large" || err?.status === 413) {
        return res.status(413).json({
            message: "Request is too large. If you uploaded a resume, please try a shorter document."
        })
    }

    return next(err)
})

const PORT = process.env.PORT || 6000
app.listen(PORT , ()=>{
    console.log(`Server running on port ${PORT}`)
    connectDb()
})
