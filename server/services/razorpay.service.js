import dotenv from "dotenv"
dotenv.config()
import Razorpay from "razorpay"

// Lazily initialize Razorpay only when actually needed.
// Eager initialization at import-time crashes the entire server on startup
// if RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not set — blocking all contributors
// who only need to work on unrelated features without Razorpay credentials.
let _razorpay = null;

function getRazorpay() {
  if (!_razorpay) {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error(
        "Razorpay keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your .env file."
      );
    }
    _razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return _razorpay;
}

export default getRazorpay;