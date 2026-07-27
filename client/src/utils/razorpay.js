const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js"

let loadPromise = null

/**
 * Load the Razorpay Checkout script on demand.
 *
 * It used to sit in index.html with no defer, blocking the parser on every
 * route while a third-party origin was contacted -- including on pages that
 * never take a payment. Loading it here means only the pricing flow pays that
 * cost, and an outage at Razorpay's CDN no longer delays rendering anywhere
 * else.
 *
 * The promise is cached so repeated calls reuse one script tag.
 */
export const loadRazorpay = () => {
    if (window.Razorpay) {
        return Promise.resolve(true)
    }

    if (loadPromise) {
        return loadPromise
    }

    loadPromise = new Promise((resolve) => {
        const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT}"]`)

        if (existing) {
            existing.addEventListener("load", () => resolve(true))
            existing.addEventListener("error", () => resolve(false))
            return
        }

        const script = document.createElement("script")
        script.src = RAZORPAY_SCRIPT
        script.async = true
        script.onload = () => resolve(true)
        script.onerror = () => {
            // Allow a retry on the next attempt rather than caching the failure.
            loadPromise = null
            resolve(false)
        }

        document.body.appendChild(script)
    })

    return loadPromise
}
