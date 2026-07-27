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
import { errorHandler, notFoundHandler, registerProcessHandlers } from "./middlewares/errorHandler.js"

const app = express()
app.use(cors({
    origin:"http://localhost:5173",
    credentials:true
}))

app.use(express.json())
app.use(cookieParser())

app.use("/api/auth" , authRouter)
app.use("/api/user", userRouter)
app.use("/api/interview" , interviewRouter)
app.use("/api/payment" , paymentRouter)

// Must be mounted after every router: the 404 catches unmatched routes, and the
// error handler is terminal.
app.use(notFoundHandler)
app.use(errorHandler)

const PORT = process.env.PORT || 6000
const server = app.listen(PORT , ()=>{
    console.log(`Server running on port ${PORT}`)
    connectDb()
})

registerProcessHandlers(server)
