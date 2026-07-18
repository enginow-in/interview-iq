import fs from "fs"
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { askAi } from "../services/openRouter.service.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";
import { sendError } from "../utils/errorResponse.js";
import {
  validateNonEmptyString,
  validateOptionalString,
  validateRequiredNumber,
  validateNonNegativeNumber,
  validateInterviewQuestionIndex,
  validateArrayOfStrings,
} from "../utils/validateRequest.js";



export const analyzeResume = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 400, "VALIDATION_ERROR", "Resume required");
    }

    const filepath = req.file.path

    const fileBuffer = await fs.promises.readFile(filepath)
    const uint8Array = new Uint8Array(fileBuffer)

    const pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;

    let resumeText = "";

    // Extract text from all pages
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();

      const pageText = content.items.map(item => item.str).join(" ");
      resumeText += pageText + "\n";
    }


    resumeText = resumeText
      .replace(/\s+/g, " ")
      .trim();

    const messages = [
      {
        role: "system",
        content: `
Extract structured data from resume.

Return strictly JSON:

{
  "role": "string",
  "experience": "string",
  "projects": ["project1", "project2"],
  "skills": ["skill1", "skill2"]
}
`
      },
      {
        role: "user",
        content: resumeText
      }
    ];


    const aiResponse = await askAi(messages)

    let parsed;
    try {
      parsed = JSON.parse(aiResponse);
    } catch (e) {
      return sendError(res, 500, "AI_PARSE_ERROR", "Failed to parse AI response JSON.");
    }

    fs.unlinkSync(filepath)

    res.json({
      role: parsed.role,
      experience: parsed.experience,
      projects: parsed.projects,
      skills: parsed.skills,
      resumeText
    });

  } catch (error) {
    console.error(error);

    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    return sendError(res, 500, "INTERNAL_ERROR", error?.message || "Failed to analyze resume.");
  }
};



export const generateQuestion = async (req, res) => {
  try {
    const { role, experience, mode, resumeText, projects, skills } = req.body || {};

    const roleErr = validateNonEmptyString(role, "role", { minLen: 1, maxLen: 2000 });
    const expErr = validateNonEmptyString(experience, "experience", { minLen: 1, maxLen: 5000 });
    const modeErr = validateNonEmptyString(mode, "mode", { minLen: 1, maxLen: 200 });

    const bodyErrors = [roleErr, expErr, modeErr].filter(Boolean);
    if (bodyErrors.length) {
      return sendError(res, 400, "VALIDATION_ERROR", "Invalid request body.", { fields: bodyErrors });
    }

    const normalizedRole = role.trim();
    const normalizedExperience = experience.trim();
    const normalizedMode = mode.trim();

    const projectsErr = validateArrayOfStrings(projects, "projects", { minLen: 1, maxLen: 500 });
    const skillsErr = validateArrayOfStrings(skills, "skills", { minLen: 1, maxLen: 500 });

    const optionalErrors = [projectsErr, skillsErr].filter(Boolean);
    if (optionalErrors.length) {
      return sendError(res, 400, "VALIDATION_ERROR", "Invalid request body.", { fields: optionalErrors });
    }

    const safeProjects = Array.isArray(projects) ? projects : [];
    const safeSkills = Array.isArray(skills) ? skills : [];

    const safeResume = typeof resumeText === "string" && resumeText.trim().length ? resumeText.trim() : "None";

    const roleToUse = normalizedRole;
    const experienceToUse = normalizedExperience;
    const modeToUse = normalizedMode;


    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    if (user.credits < 50) {
      return res.status(400).json({
        message: "Not enough credits. Minimum 50 required."
      });
    }

    const projectText = Array.isArray(projects) && projects.length
      ? projects.join(", ")
      : "None";

    const skillsText = Array.isArray(skills) && skills.length
      ? skills.join(", ")
      : "None";

    const userPrompt = `
    Role:${roleToUse}
    Experience:${experienceToUse}
    InterviewMode:${modeToUse}
    Projects:${projectText}
    Skills:${skillsText},
    Resume:${safeResume}
    `;

    if (!userPrompt.trim()) {
      return sendError(res, 400, "VALIDATION_ERROR", "Prompt content is empty.");
    }


    const messages = [

      {
        role: "system",
        content: `
You are a real human interviewer conducting a professional interview.

Speak in simple, natural English as if you are directly talking to the candidate.

Generate exactly 5 interview questions.

Strict Rules:
- Each question must contain between 15 and 25 words.
- Each question must be a single complete sentence.
- Do NOT number them.
- Do NOT add explanations.
- Do NOT add extra text before or after.
- One question per line only.
- Keep language simple and conversational.
- Questions must feel practical and realistic.

Difficulty progression:
Question 1 → easy  
Question 2 → easy  
Question 3 → medium  
Question 4 → medium  
Question 5 → hard  

Make questions based on the candidate’s role, experience,interviewMode, projects, skills, and resume details.
`
      }
      ,
      {
        role: "user",
        content: userPrompt
      }
    ];


    const aiResponse = await askAi(messages)

    if (!aiResponse || !aiResponse.trim()) {
      return sendError(res, 500, "INTERNAL_ERROR", "AI returned empty response.");
    }


    const questionsArray = aiResponse
      .split("\n")
      .map(q => q.trim())
      .filter(q => q.length > 0)
      .slice(0, 5);

    if (questionsArray.length === 0) {
      return sendError(res, 500, "INTERNAL_ERROR", "AI failed to generate questions.");
    }

    if (!Array.isArray(questionsArray) || questionsArray.length !== 5) {
      return sendError(res, 500, "INTERNAL_ERROR", "AI returned invalid questions payload.");
    }


    user.credits -= 50;


    await user.save();

    const interview = await Interview.create({

      userId: user._id,
      role,
      experience,
      mode,
      resumeText: safeResume,
      questions: questionsArray.map((q, index) => ({
        question: q,
        difficulty: ["easy", "easy", "medium", "medium", "hard"][index],
        timeLimit: [60, 60, 90, 90, 120][index],
      }))
    })

    res.json({
      interviewId: interview._id,
      creditsLeft: user.credits,
      userName: user.name,
      questions: interview.questions
    });
  } catch (error) {
      return sendError(res, 500, "INTERNAL_ERROR", `failed to create interview ${error}`);
  }
}



export const submitAnswer = async (req, res) => {
  try {
    const { interviewId, questionIndex, answer, timeTaken } = req.body || {};

    if (typeof interviewId !== "string" || !interviewId.trim()) {
      return sendError(res, 400, "VALIDATION_ERROR", "interviewId is required.");
    }

    if (answer === undefined) {
      return sendError(res, 400, "VALIDATION_ERROR", "answer is required.");
    }

    const interviewExists = await Interview.findById(interviewId.trim());

    if (!interviewExists) {
      return sendError(res, 404, "NOT_FOUND", "Interview not found.");
    }

    const qIndexErr = validateInterviewQuestionIndex(questionIndex, interviewExists.questions.length);
    if (qIndexErr) {
      return sendError(res, 400, "VALIDATION_ERROR", qIndexErr.message, { fields: [qIndexErr] });
    }

    if (timeTaken === undefined || timeTaken === null) {
      return sendError(res, 400, "VALIDATION_ERROR", "timeTaken is required.");
    }

    const ttErr = validateNonNegativeNumber(timeTaken, "timeTaken", { integer: false });
    if (ttErr) {
      return sendError(res, 400, "VALIDATION_ERROR", ttErr.message, { fields: [ttErr] });
    }


    const answerErr = validateOptionalString(answer, "answer", { minLen: 1, maxLen: 20000 });
    if (answerErr && answer !== undefined && answer !== null) {
      return sendError(res, 400, "VALIDATION_ERROR", answerErr.message, { fields: [answerErr] });
    }

    const interview = interviewExists;
    const question = interview.questions[questionIndex];


    // If no answer
    if (!answer) {
      question.score = 0;
      question.feedback = "You did not submit an answer.";
      question.answer = "";

      await interview.save();

      return res.json({
        feedback: question.feedback
      });
    }

    // If time exceeded
    if (timeTaken > question.timeLimit) {
      question.score = 0;
      question.feedback = "Time limit exceeded. Answer not evaluated.";
      question.answer = answer;

      await interview.save();

      return res.json({
        feedback: question.feedback
      });
    }


    const messages = [
      {
        role: "system",
        content: `
You are a professional human interviewer evaluating a candidate's answer in a real interview.

Evaluate naturally and fairly, like a real person would.

Score the answer in these areas (0 to 10):

1. Confidence – Does the answer sound clear, confident, and well-presented?
2. Communication – Is the language simple, clear, and easy to understand?
3. Correctness – Is the answer accurate, relevant, and complete?

Rules:
- Be realistic and unbiased.
- Do not give random high scores.
- If the answer is weak, score low.
- If the answer is strong and detailed, score high.
- Consider clarity, structure, and relevance.

Calculate:
finalScore = average of confidence, communication, and correctness (rounded to nearest whole number).

Feedback Rules:
- Write natural human feedback.
- 10 to 15 words only.
- Sound like real interview feedback.
- Can suggest improvement if needed.
- Do NOT repeat the question.
- Do NOT explain scoring.
- Keep tone professional and honest.

Return ONLY valid JSON in this format:

{
  "confidence": number,
  "communication": number,
  "correctness": number,
  "finalScore": number,
  "feedback": "short human feedback"
}
`
      }
      ,
      {
        role: "user",
        content: `
Question: ${question.question}
Answer: ${answer}
`
      }
    ];


    const aiResponse = await askAi(messages)

    if (!aiResponse || !aiResponse.trim()) {
      return sendError(res, 500, "INTERNAL_ERROR", "AI returned empty response.");
    }

    let parsed;

    try {
      parsed = JSON.parse(aiResponse);
    } catch (e) {
      return sendError(res, 500, "AI_PARSE_ERROR", "Failed to parse AI response JSON.");
    }

    if (
      typeof parsed?.confidence !== "number" ||
      typeof parsed?.communication !== "number" ||
      typeof parsed?.correctness !== "number" ||
      typeof parsed?.finalScore !== "number" ||
      typeof parsed?.feedback !== "string"
    ) {
      return sendError(res, 500, "INTERNAL_ERROR", "AI returned invalid scoring payload.");
    }


    question.answer = answer;

    question.confidence = parsed.confidence;
    question.communication = parsed.communication;
    question.correctness = parsed.correctness;
    question.score = parsed.finalScore;
    question.feedback = parsed.feedback;
    await interview.save();


    return res.status(200).json({feedback :parsed.feedback})
  } catch (error) {
    return res.status(500).json({message:`failed to submit answer ${error}`})

  }
}


export const finishInterview = async (req,res) => {
  try {
    const { interviewId } = req.body || {};

    if (typeof interviewId !== "string" || !interviewId.trim()) {
      return sendError(res, 400, "VALIDATION_ERROR", "interviewId is required.");
    }

    const interview = await Interview.findById(interviewId.trim());

    if (!interview) {
      return sendError(res, 404, "NOT_FOUND", "Interview not found.");
    }


    const totalQuestions = interview.questions.length;

    let totalScore = 0;
    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;

    interview.questions.forEach((q) => {
      totalScore += q.score || 0;
      totalConfidence += q.confidence || 0;
      totalCommunication += q.communication || 0;
      totalCorrectness += q.correctness || 0;
    });

    const finalScore = totalQuestions
      ? totalScore / totalQuestions
      : 0;

    const avgConfidence = totalQuestions
      ? totalConfidence / totalQuestions
      : 0;

    const avgCommunication = totalQuestions
      ? totalCommunication / totalQuestions
      : 0;

    const avgCorrectness = totalQuestions
      ? totalCorrectness / totalQuestions
      : 0;

    interview.finalScore = finalScore;
    interview.status = "completed";


    await interview.save();

    return res.status(200).json({
      finalScore: Number(finalScore.toFixed(1)),
      confidence: Number(avgConfidence.toFixed(1)),
      communication: Number(avgCommunication.toFixed(1)),
      correctness: Number(avgCorrectness.toFixed(1)),

      questionWiseScore: interview.questions.map((q) => ({
        question: q.question,
        score: q.score || 0,
        feedback: q.feedback || "",
        confidence: q.confidence || 0,
        communication: q.communication || 0,
        correctness: q.correctness || 0,
      })),
    })
  } catch (error) {
    return res.status(500).json({message:`failed to finish Interview ${error}`})
  }
}


export const getMyInterviews = async (req,res) => {
  try {
    const interviews = await Interview.find({userId:req.userId})
    .sort({ createdAt: -1 })
    .select("role experience mode finalScore status createdAt");

    return res.status(200).json(interviews)

  } catch (error) {
     return res.status(500).json({message:`failed to find currentUser Interview ${error}`})
  }
}

export const getInterviewReport = async (req,res) => {
  try {
    const interview = await Interview.findById(req.params.id)

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }


    const totalQuestions = interview.questions.length;

    let totalConfidence = 0;
    let totalCommunication = 0;
    let totalCorrectness = 0;

    interview.questions.forEach((q) => {
      totalConfidence += q.confidence || 0;
      totalCommunication += q.communication || 0;
      totalCorrectness += q.correctness || 0;
    });
    const avgConfidence = totalQuestions
      ? totalConfidence / totalQuestions
      : 0;

    const avgCommunication = totalQuestions
      ? totalCommunication / totalQuestions
      : 0;

    const avgCorrectness = totalQuestions
      ? totalCorrectness / totalQuestions
      : 0;

       return res.json({
      finalScore: interview.finalScore,
      confidence: Number(avgConfidence.toFixed(1)),
      communication: Number(avgCommunication.toFixed(1)),
      correctness: Number(avgCorrectness.toFixed(1)),
      questionWiseScore: interview.questions
    });

  } catch (error) {
    return res.status(500).json({message:`failed to find currentUser Interview report ${error}`})
  }
}




