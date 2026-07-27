/**
 * Size limits for resume handling.
 *
 * These three values are related and must stay consistent: text extracted from
 * a PDF is returned to the client, sent back on the next request, and has to
 * fit inside the JSON body limit. Sizing them independently is how a resume
 * ends up extractable but unpostable.
 */

// Pages read from an uploaded PDF. A resume is a handful of pages; the rest is
// almost always an appended portfolio or publication list.
export const MAX_RESUME_PAGES = 10;

// Hard ceiling on extracted characters, whichever comes first. Roughly five
// pages of dense text, and comfortably more than a real resume needs.
export const MAX_RESUME_CHARS = 20000;

// JSON body limit. Must leave clear headroom above MAX_RESUME_CHARS once the
// text is JSON-escaped and sent alongside role, experience, projects and
// skills. Express defaults this to 100kb, which is below what unbounded
// extraction could produce.
export const JSON_BODY_LIMIT = "256kb";
