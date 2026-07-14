import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { upload } from "../middlewares/multer.js";
import rateLimit from "express-rate-limit";
import {
  analyzeResume,
  finishInterview,
  generateQuestion,
  getInterviewReport,
  getMyInterviews,
  submitAnswer,
} from "../controllers/interview.controller.js";

const interviewRouter = express.Router();

const getUserOrIpKey = (req) => {
  // isAuth sets req.userId, so prefer that.
  return req.userId ? String(req.userId) : req.ip;
};

const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 5, // 5 requests per window per user/ip
  keyGenerator: (req) => `ai:${getUserOrIpKey(req)}`,
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  message: { message: "Too many requests. Please try again shortly." },
});

interviewRouter.post("/resume", isAuth, upload.single("resume"), aiRateLimiter, analyzeResume);
interviewRouter.post(
  "/generate-questions",
  isAuth,
  aiRateLimiter,
  generateQuestion
);
interviewRouter.post("/submit-answer", isAuth, aiRateLimiter, submitAnswer);
interviewRouter.post("/finish", isAuth, finishInterview);

interviewRouter.get("/get-interview", isAuth, getMyInterviews);
interviewRouter.get("/report/:id", isAuth, getInterviewReport);

export default interviewRouter;

