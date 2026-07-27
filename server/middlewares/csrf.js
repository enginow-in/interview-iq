import crypto from "crypto"

/**
 * CSRF protection using the double-submit cookie pattern.
 *
 * Authentication is a cookie the browser attaches automatically, so a request
 * forged by another origin is otherwise indistinguishable from a genuine one.
 * The defence is to require a value that an attacker's page can cause to be
 * *sent* but cannot *read*:
 *
 *   - csrfToken is a random value in a readable (non-HttpOnly) cookie.
 *   - The client echoes it back in the X-CSRF-Token header.
 *   - The two must match.
 *
 * A cross-origin page can trigger the cookie being sent, but the same-origin
 * policy stops it reading the cookie to set the header.
 *
 * Note that CORS is not a substitute here. A "simple" request -- a form post
 * with urlencoded, multipart or text/plain content -- is sent with cookies and
 * no preflight, and the server commits the side effect regardless of whether
 * the attacker is allowed to read the response.
 */

export const CSRF_COOKIE = "csrfToken"
export const CSRF_HEADER = "x-csrf-token"

// Methods that cannot change state, so they need no token.
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"])

export const generateCsrfToken = () => crypto.randomBytes(32).toString("hex")

/**
 * Cookie options for the CSRF token.
 *
 * Deliberately NOT httpOnly: the client has to read this one to set the
 * header. That is safe -- the token is not a credential on its own, it only
 * proves the request came from a page that could read our cookies.
 */
export const csrfCookieOptions = (sessionCookieOptions = {}) => ({
    ...sessionCookieOptions,
    httpOnly: false,
})

/**
 * Issue a CSRF token cookie on safe requests when one is not already present,
 * so the client always has a token to echo before it needs to make its first
 * state-changing request (including login).
 */
export const ensureCsrfCookie = (cookieOptions = {}) => (req, res, next) => {
    if (!req.cookies?.[CSRF_COOKIE]) {
        res.cookie(CSRF_COOKIE, generateCsrfToken(), csrfCookieOptions(cookieOptions))
    }

    return next()
}

const safeCompare = (a, b) => {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
        return false
    }

    return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"))
}

/**
 * Reject state-changing requests that do not carry a matching CSRF token.
 *
 * Applied globally so a newly added route is protected by default rather than
 * by someone remembering to protect it. Routes that are authenticated by
 * signature rather than by cookie (the Razorpay webhook) must be mounted
 * before this, or listed in `exempt`.
 */
export const csrfProtection = ({ exempt = [] } = {}) => (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) {
        return next()
    }

    if (exempt.some((path) => req.path === path || req.path.startsWith(`${path}/`))) {
        return next()
    }

    const cookieToken = req.cookies?.[CSRF_COOKIE]
    const headerToken = req.get(CSRF_HEADER)

    if (!cookieToken || !headerToken) {
        return res.status(403).json({
            message: "Missing CSRF token. Please refresh the page and try again."
        })
    }

    if (!safeCompare(cookieToken, headerToken)) {
        return res.status(403).json({
            message: "Invalid CSRF token. Please refresh the page and try again."
        })
    }

    return next()
}

/**
 * Validate the Origin header against the configured client URL.
 *
 * Defence in depth alongside the token: Origin is present on cross-site state
 * changing requests and cannot be forged by page JavaScript. Requests with no
 * Origin (server-to-server, some same-origin navigations) are passed through
 * to the token check rather than rejected here.
 */
export const originCheck = (allowedOrigin) => (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) {
        return next()
    }

    const origin = req.get("origin")

    if (origin && allowedOrigin && origin !== allowedOrigin) {
        return res.status(403).json({ message: "Request origin is not allowed." })
    }

    return next()
}
