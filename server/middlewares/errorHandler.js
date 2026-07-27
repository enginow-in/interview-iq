/**
 * Central error handling for the API.
 *
 * Everything that reaches here is logged in full, and only a safe message is
 * returned. Nothing interpolates an error object into a response body.
 */

const GENERIC_MESSAGES = {
    400: "Invalid request.",
    401: "Authentication required.",
    403: "You do not have access to this resource.",
    404: "Resource not found.",
    409: "Request conflicts with the current state.",
    500: "Something went wrong. Please try again.",
    502: "An upstream service failed. Please try again.",
}

const isProduction = () => process.env.NODE_ENV === "production"

/**
 * JSON 404 for unmatched routes.
 *
 * Without this Express falls through to its default handler and answers a JSON
 * API with an HTML error page, which breaks clients on parse rather than on
 * status.
 */
export const notFoundHandler = (req, res) => {
    res.status(404).json({ message: "Route not found" })
}

/**
 * Terminal error handler. Must be mounted after all routers, and must keep the
 * four-argument signature for Express to recognise it.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    // A failure after the response started cannot be reported in the body;
    // hand it to Express to close the connection.
    if (res.headersSent) {
        return next(err)
    }

    const status =
        Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode <= 599
            ? err.statusCode
            : 500

    // The only place the real error is recorded. Previously errors were
    // serialised into responses and never logged at all.
    console.error(`[${req.method} ${req.originalUrl}]`, err)

    const message =
        err?.isOperational && err.message
            ? err.message
            : GENERIC_MESSAGES[status] || GENERIC_MESSAGES[500]

    const body = { message }

    // Stack traces are a development aid only, and are never sent in production.
    if (!isProduction() && err?.stack) {
        body.stack = err.stack
    }

    res.status(status).json(body)
}

/**
 * Log and shut down cleanly on failures that escape the request lifecycle.
 * Without these an unhandled rejection terminates the process on Node 15+ with
 * no record of why.
 */
export const registerProcessHandlers = (server) => {
    const shutdown = (reason, error) => {
        console.error(`${reason}:`, error)

        if (server) {
            server.close(() => process.exit(1))
            // Do not wait indefinitely for in-flight connections to drain.
            setTimeout(() => process.exit(1), 10000).unref()
            return
        }

        process.exit(1)
    }

    process.on("unhandledRejection", (error) => shutdown("Unhandled promise rejection", error))
    process.on("uncaughtException", (error) => shutdown("Uncaught exception", error))
}
