import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";
import razorpay from "../services/razorpay.service.js";
import crypto from "crypto"

export const createOrder = async (req,res) => {
    try {
        const {planId, amount, credits} = req.body;
          if (!amount || !credits) {
      return res.status(400).json({ message: "Invalid plan data" });
    }

     const options = {
      amount: amount * 100, // convert to paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options)

     await Payment.create({
      userId: req.userId,
      planId,
      amount,
      credits,
      razorpayOrderId: order.id,
      status: "created",
    });

    return res.json(order);

    
    } catch (error) {
         return res.status(500).json({message:`failed to create Razorpay order ${error}`})
    }
}


/**
 * Mark a payment paid and grant its credits, at most once.
 *
 * Both the browser success callback and the Razorpay webhook call this, and
 * either may arrive first (or both at once). The status flip is an atomic
 * conditional update, so exactly one caller can claim the payment and grant
 * credits; every later caller sees it as already processed.
 */
const fulfillPayment = async (razorpayOrderId, razorpayPaymentId) => {
    const payment = await Payment.findOneAndUpdate(
        { razorpayOrderId, status: { $ne: "paid" } },
        { status: "paid", razorpayPaymentId },
        { new: true }
    );

    if (!payment) {
        // Either already fulfilled by the other path, or an order we never created.
        const existing = await Payment.findOne({ razorpayOrderId });
        return existing
            ? { outcome: "already_processed", payment: existing }
            : { outcome: "not_found" };
    }

    const user = await User.findByIdAndUpdate(
        payment.userId,
        { $inc: { credits: payment.credits } },
        { new: true }
    );

    return { outcome: "fulfilled", payment, user };
}

export const verifyPayment = async (req,res) => {
    try {
        const {razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature} = req.body

      const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    const result = await fulfillPayment(razorpay_order_id, razorpay_payment_id);

    if (result.outcome === "not_found") {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (result.outcome === "already_processed") {
      // The webhook got here first. The credits are already granted, so report
      // success and return the current balance rather than an error.
      const user = await User.findById(result.payment.userId);

      return res.json({
        success: true,
        message: "Already processed",
        user,
      });
    }

    res.json({
      success: true,
      message: "Payment verified and credits added",
      user: result.user,
    });

    } catch (error) {
         return res.status(500).json({message:`failed to verify Razorpay payment ${error}`})
    }
}


/**
 * Razorpay webhook receiver.
 *
 * This is the fulfilment path that does not depend on the customer's browser
 * surviving the payment. It is deliberately not behind isAuth: a webhook has no
 * user session, and the signature is what authenticates it.
 *
 * req.body must be the raw Buffer (see the express.raw mount in index.js) --
 * the signature is computed over the exact bytes Razorpay sent, and a parsed
 * and re-serialised body will not reproduce them.
 */
export const handleRazorpayWebhook = async (req,res) => {
    try {
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

        if (!secret) {
            console.error("RAZORPAY_WEBHOOK_SECRET is not configured; rejecting webhook");
            return res.status(500).json({ message: "Webhook not configured" });
        }

        const signature = req.get("x-razorpay-signature");
        const rawBody = Buffer.isBuffer(req.body) ? req.body : null;

        if (!signature || !rawBody) {
            return res.status(400).json({ message: "Missing webhook signature or body" });
        }

        const expectedSignature = crypto
            .createHmac("sha256", secret)
            .update(rawBody)
            .digest("hex");

        // Constant-time comparison: this endpoint is unauthenticated and the
        // signature is the only thing gating it.
        const provided = Buffer.from(signature, "utf8");
        const expected = Buffer.from(expectedSignature, "utf8");

        if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
            return res.status(400).json({ message: "Invalid webhook signature" });
        }

        let event;
        try {
            event = JSON.parse(rawBody.toString("utf8"));
        } catch {
            return res.status(400).json({ message: "Invalid webhook payload" });
        }

        const entity = event?.payload?.payment?.entity;
        const orderId = entity?.order_id;
        const paymentId = entity?.id;

        if (event?.event === "payment.captured") {
            if (!orderId || !paymentId) {
                return res.status(400).json({ message: "Malformed payment.captured payload" });
            }

            const result = await fulfillPayment(orderId, paymentId);

            if (result.outcome === "not_found") {
                // Most likely the order record has not been written yet. A
                // non-2xx tells Razorpay to retry, which resolves the race.
                console.error(`webhook payment.captured for unknown order ${orderId}`);
                return res.status(404).json({ message: "Payment not found" });
            }

            console.log(`webhook payment.captured for ${orderId}: ${result.outcome}`);
            return res.status(200).json({ received: true, outcome: result.outcome });
        }

        if (event?.event === "payment.failed") {
            if (orderId) {
                await Payment.findOneAndUpdate(
                    { razorpayOrderId: orderId, status: "created" },
                    { status: "failed", razorpayPaymentId: paymentId }
                );
            }

            return res.status(200).json({ received: true });
        }

        // Acknowledge anything else so Razorpay stops retrying events we do
        // not act on.
        return res.status(200).json({ received: true, ignored: event?.event });

    } catch (error) {
        console.error("failed to handle Razorpay webhook:", error);
        return res.status(500).json({ message: "Webhook processing failed" });
    }
}