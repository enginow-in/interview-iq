import mongoose from "mongoose"

const paymentSchema = new mongoose.Schema({
     userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    planId: String,
    amount: Number,
    credits: Number,
    razorpayOrderId: String,
    razorpayPaymentId: String,
    status: {
      type: String,
      enum: ["created", "paid", "failed"],
      default: "created",
    },
},{timestamps:true})

// verifyPayment looks a payment up by razorpayOrderId while the customer waits
// on the Razorpay success handler, so it must be a point query rather than a
// scan of the fastest-growing collection.
//
// The unique constraint matters as much as the speed: it enforces one payment
// record per Razorpay order at the database level. The status === "paid" check
// in verifyPayment is what prevents double-crediting, and it can only be relied
// on if a single row exists for an order.
//
// sparse, so any existing document without an order id does not block the
// index build.
paymentSchema.index({ razorpayOrderId: 1 }, { unique: true, sparse: true })

// Per-user payment history, which this schema clearly anticipates.
paymentSchema.index({ userId: 1, createdAt: -1 })

const Payment = mongoose.model("Payment",paymentSchema)

export default Payment