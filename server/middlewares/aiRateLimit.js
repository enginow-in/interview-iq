const windowMs = 60 * 1000;
const maxRequests = 10;
const requests = new Map();

const aiRateLimit = (req, res, next) => {
  const key = String(req.userId || req.ip);
  const now = Date.now();
  const recent = (requests.get(key) || []).filter((timestamp) => now - timestamp < windowMs);

  if (recent.length >= maxRequests) {
    const retryAfter = Math.ceil((windowMs - (now - recent[0])) / 1000);
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({ message: "Too many AI requests. Please try again shortly." });
  }

  recent.push(now);
  requests.set(key, recent);
  return next();
};

export default aiRateLimit;
