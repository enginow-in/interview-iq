import express from "express"
import dotenv from "dotenv"
import connectDb from "./config/connectDb.js"
import cookieParser from "cookie-parser"
dotenv.config()
import cors from "cors"
import authRouter from "./routes/auth.route.js"
import userRouter from "./routes/user.route.js"
import interviewRouter from "./routes/interview.route.js"
import paymentRouter, { paymentWebhookRouter } from "./routes/payment.route.js"

const app = express()
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}))

// Must precede express.json(): the webhook signature is computed over the raw
// request bytes, and once express.json() has consumed the stream those bytes
// cannot be recovered.
app.use("/api/payment/webhook" , paymentWebhookRouter)

app.use(express.json())
app.use(cookieParser())

app.use("/api/auth" , authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview" , interviewRouter)
app.use("/api/payment" , paymentRouter)

const PORT = process.env.PORT || 6000
app.listen(PORT , ()=>{
    console.log(`Server running on port ${PORT}`)
    connectDb()
})
