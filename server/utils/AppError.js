/**
 * An error carrying an HTTP status and a message that is safe to send to the
 * client.
 *
 * Errors that are not AppError instances are treated as unexpected: they are
 * logged in full server-side and reported to the client as a generic failure,
 * so internal detail cannot leak through a response body.
 */
export class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message)

        this.name = "AppError"
        this.statusCode = statusCode

        // Marks this error as one whose message was written for the client.
        this.isOperational = true

        Error.captureStackTrace?.(this, this.constructor)
    }
}

export default AppError
