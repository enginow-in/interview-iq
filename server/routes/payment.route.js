import express from "express"
import isAuth from "../middlewares/isAuth.js"
import { createOrder, handleRazorpayWebhook, verifyPayment } from "../controllers/payment.controller.js"



const paymentRouter = express.Router()

paymentRouter.post("/order" , isAuth , createOrder )
paymentRouter.post("/verify" , isAuth , verifyPayment )

/**
 * Mounted separately in index.js, ahead of express.json(), because the webhook
 * signature is verified against the raw request bytes. It carries no isAuth:
 * Razorpay has no user session, and the signature is the authentication.
 */
export const paymentWebhookRouter = express.Router()

paymentWebhookRouter.post(
    "/",
    express.raw({ type: "application/json" }),
    handleRazorpayWebhook
)


export default paymentRouter
