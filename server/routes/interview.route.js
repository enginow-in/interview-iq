import express from "express"
import isAuth from "../middlewares/isAuth.js"
import { upload } from "../middlewares/multer.js"
import { analyzeResume, discardActiveInterview, finishInterview, generateQuestion, getActiveInterview, getInterviewReport, getMyInterviews, submitAnswer } from "../controllers/interview.controller.js"




const interviewRouter = express.Router()

interviewRouter.post("/resume",isAuth,upload.single("resume"),analyzeResume)
interviewRouter.post("/generate-questions",isAuth,generateQuestion)
interviewRouter.post("/submit-answer",isAuth,submitAnswer)
interviewRouter.post("/finish",isAuth,finishInterview)
interviewRouter.post("/discard",isAuth,discardActiveInterview)

interviewRouter.get("/get-interview",isAuth,getMyInterviews)
interviewRouter.get("/active",isAuth,getActiveInterview)
interviewRouter.get("/report/:id",isAuth,getInterviewReport)



export default interviewRouter