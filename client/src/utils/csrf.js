import axios from "axios"
import { ServerUrl } from "../App"

/**
 * Attaches the CSRF token to every state-changing request.
 *
 * The server sets a readable csrfToken cookie and requires the same value back
 * in the X-CSRF-Token header. A cross-origin page can cause the cookie to be
 * sent but cannot read it, so it cannot produce a matching header.
 *
 * Registered as a global axios interceptor so existing call sites need no
 * changes.
 */

const CSRF_COOKIE = "csrfToken"
const CSRF_HEADER = "X-CSRF-Token"

const SAFE_METHODS = ["get", "head", "options"]

export const readCsrfCookie = () => {
    const match = document.cookie
        .split("; ")
        .find((entry) => entry.startsWith(`${CSRF_COOKIE}=`))

    return match ? decodeURIComponent(match.slice(CSRF_COOKIE.length + 1)) : null
}

// De-duplicates concurrent fetches so a burst of requests on a cold start does
// not trigger several token requests.
let pendingTokenRequest = null

const ensureCsrfToken = async () => {
    const existing = readCsrfCookie()

    if (existing) {
        return existing
    }

    if (!pendingTokenRequest) {
        pendingTokenRequest = axios
            .get(`${ServerUrl}/api/auth/csrf-token`, { withCredentials: true })
            .then((result) => result.data?.csrfToken || readCsrfCookie())
            .catch(() => null)
            .finally(() => {
                pendingTokenRequest = null
            })
    }

    return pendingTokenRequest
}

export const registerCsrfInterceptor = () => {
    axios.interceptors.request.use(async (config) => {
        const method = (config.method || "get").toLowerCase()

        if (SAFE_METHODS.includes(method)) {
            return config
        }

        const token = await ensureCsrfToken()

        if (token) {
            config.headers = config.headers || {}
            config.headers[CSRF_HEADER] = token
        }

        return config
    })
}
