import dotenv from "dotenv"
dotenv.config()

/**
 * Session cookie attributes, derived from configuration.
 *
 * SameSite and Secure cannot be hard-coded: the values that work on localhost
 * are exactly the values that break a deployed build. When the client and the
 * API are on different sites, the browser only sends the cookie if it was
 * issued as SameSite=None, and it only accepts SameSite=None together with
 * Secure. When both run on localhost over plain HTTP, Secure would stop the
 * cookie being stored at all.
 *
 * Evaluated once at import time so an impossible combination stops the server
 * from starting rather than failing silently on every login.
 */

export const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000

const ALLOWED_SAME_SITE = ["strict", "lax", "none"]

const parseBoolean = (value, fallback) => {
    if (value === undefined || value === null || String(value).trim() === "") {
        return fallback
    }

    const normalized = String(value).trim().toLowerCase()

    if (["true", "1", "yes"].includes(normalized)) {
        return true
    }

    if (["false", "0", "no"].includes(normalized)) {
        return false
    }

    throw new Error(
        `COOKIE_SECURE must be true or false, received "${value}".`
    )
}

const resolveCookieOptions = () => {
    const isProduction = process.env.NODE_ENV === "production"

    const sameSite = String(
        process.env.COOKIE_SAMESITE || (isProduction ? "none" : "lax")
    )
        .trim()
        .toLowerCase()

    if (!ALLOWED_SAME_SITE.includes(sameSite)) {
        throw new Error(
            `COOKIE_SAMESITE must be one of ${ALLOWED_SAME_SITE.join(", ")}, received "${sameSite}".`
        )
    }

    const secure = parseBoolean(process.env.COOKIE_SECURE, isProduction)

    // Browsers reject this combination outright, so the session cookie would
    // never be stored. Fail here rather than at every login.
    if (sameSite === "none" && !secure) {
        throw new Error(
            "COOKIE_SAMESITE=none requires COOKIE_SECURE=true, otherwise browsers reject the session cookie."
        )
    }

    return { sameSite, secure, path: "/" }
}

/**
 * Attributes shared by the cookie that is set and the cookie that is cleared.
 *
 * A cookie is only deleted when the clearing Set-Cookie matches the original's
 * Path, SameSite and Secure attributes, so both call sites must use these.
 */
export const cookieOptions = resolveCookieOptions()
