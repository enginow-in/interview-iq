import axios from "axios"

/**
 * Application configuration and the shared HTTP client.
 *
 * This lives in its own module rather than in App.jsx so that components can
 * import it without importing the root component back. Exporting ServerUrl
 * from App.jsx made every network-calling component depend on its own
 * ancestor, which meant seven import cycles and no safe place to read the
 * value at module scope.
 */

export const ServerUrl = "http://localhost:8000"

/**
 * Shared axios instance.
 *
 * Sets the base URL and credentials once instead of at each call site, and
 * gives every request a timeout so a stalled server surfaces as an error
 * rather than a spinner that never stops.
 */
export const api = axios.create({
    baseURL: ServerUrl,
    withCredentials: true,
    timeout: 15000,
})

/**
 * Timeout for the endpoints that wait on an AI model. Those legitimately take
 * far longer than an ordinary request, so they opt out of the default rather
 * than the default being stretched to accommodate them.
 */
export const AI_REQUEST_TIMEOUT = 90000
