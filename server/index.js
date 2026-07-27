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
import { csrfProtection, ensureCsrfCookie, originCheck } from "./middlewares/csrf.js"

const CLIENT_URL = "http://localhost:5173"

const app = express()
app.use(cors({
    origin:CLIENT_URL,
    credentials:true
}))

app.use(express.json())
app.use(cookieParser())

// CSRF protection, mounted globally and ahead of every router so a newly added
// state-changing route is covered by default rather than by remembering.
// Requires cookieParser above it.
app.use(ensureCsrfCookie())
app.use(originCheck(CLIENT_URL))
app.use(csrfProtection())

app.use("/api/auth" , authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview" , interviewRouter)
app.use("/api/payment" , paymentRouter)

const PORT = process.env.PORT || 6000
app.listen(PORT , ()=>{
    console.log(`Server running on port ${PORT}`)
    connectDb()
})
