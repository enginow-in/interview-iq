import fs from "fs"
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { askAi } from "../services/openRouter.service.js";
import User from "../models/user.model.js";
import Interview from "../models/interview.model.js";

const safeParseJson = (aiResponse, { requiredKeys = [], validateFn } = {}) => {
  const raw = typeof aiResponse === "string" ? aiResponse : "";

  // Extract the first JSON object in the response (handles trailing text).
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) {
    return { ok: false, errorMessage: "AI response does not contain a JSON object.", raw };
  }

  const jsonStr = match[0];

  let parsed;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (e) {
    return {
      ok: false,
      errorMessage: `AI returned malformed JSON: ${e?.message || "unknown error"}`,
      raw,
      jsonStr,
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, errorMessage: "Parsed JSON is not an object.", raw, jsonStr };
  }

  for (const key of requiredKeys) {
    if (!(key in parsed)) {
      return { ok: false, errorMessage: `Missing required field: ${key}`, raw, jsonStr };
    }
  }

  // Common type validations for our known schemas.
  if (typeof parsed.confidence !== "undefined" && typeof parsed.confidence !== "number") {
    return { ok: false, errorMessage: "Field confidence must be a number.", raw, jsonStr };
  }
  if (typeof parsed.communication !== "undefined" && typeof parsed.communication !== "number") {
    return { ok: false, errorMessage: "Field communication must be a number.", raw, jsonStr };
  }
  if (typeof parsed.correctness !== "undefined" && typeof parsed.correctness !== "number") {
    return { ok: false, errorMessage: "Field correctness must be a number.", raw, jsonStr };
  }
  if (typeof parsed.finalScore !== "undefined" && typeof parsed.finalScore !== "number") {
    return { ok: false, errorMessage: "Field finalScore must be a number.", raw, jsonStr };
  }

  if (typeof parsed.feedback !== "undefined" && typeof parsed.feedback !== "string") {
    return { ok: false, errorMessage: "Field feedback must be a string.", raw, jsonStr };
  }

  if (Array.isArray(parsed.projects) && !parsed.projects.every((p) => typeof p === "string")) {
    return { ok: false, errorMessage: "Field projects must be an array of strings.", raw, jsonStr };
  }
  if (Array.isArray(parsed.skills) && !parsed.skills.every((s) => typeof s === "string")) {
    return { ok: false, errorMessage: "Field skills must be an array of strings.", raw, jsonStr };
  }

  if (typeof validateFn === "function") {
    const res = validateFn(parsed);
    if (res === true) return { ok: true, value: parsed };
    if (typeof res === "string") {
      return { ok: false, errorMessage: res, raw, jsonStr };
    }
    if (res && res.ok === false) {
      return res;
    }
  }

  return { ok: true, value: parsed };
};

const retryParseJsonOnce = async (messages, parseConfig, buildRetryMessages) => {
  const aiResponse1 = await askAi(messages);
  const parsed1 = safeParseJson(aiResponse1, parseConfig);
  if (parsed1.ok) return { parsed: parsed1.value, raw: aiResponse1, error: null };

  const retryMessages = buildRetryMessages(messages);
  const aiResponse2 = await askAi(retryMessages);
  const parsed2 = safeParseJson(aiResponse2, parseConfig);
  if (parsed2.ok) return { parsed: parsed2.value, raw: aiResponse2, error: null };

  return {
    parsed: null,
    raw: aiResponse2,
    error: parsed2.errorMessage || parsed1.errorMessage || "Invalid JSON from AI",
  };
};

export const analyzeResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Resume required" });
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


    const parseConfig = {
      requiredKeys: ["role", "experience", "projects", "skills"],
      validateFn: (p) => {
        if (typeof p.role !== "string" || !p.role.trim()) return "Field role must be a non-empty string.";
        if (typeof p.experience !== "string" || !p.experience.trim()) return "Field experience must be a non-empty string.";
        if (!Array.isArray(p.projects)) return "Field projects must be an array.";
        if (!Array.isArray(p.skills)) return "Field skills must be an array.";
        if (!p.projects.every((x) => typeof x === "string")) return "Field projects must be an array of strings.";
        if (!p.skills.every((x) => typeof x === "string")) return "Field skills must be an array of strings.";
        return true;
      },
    };

    const retryResult = await retryParseJsonOnce(messages, parseConfig, (baseMessages) => {
      const stricter = [
        ...baseMessages,
        {
          role: "system",
          content: "Return ONLY valid JSON. No markdown. No trailing text.",
        },
      ];
      return stricter;
    });

    if (!retryResult.parsed) {
      fs.unlinkSync(filepath);
      return res.status(502).json({
        message: `AI returned invalid JSON: ${retryResult.error}`,
      });
    }

    const parsed = retryResult.parsed;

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

    return res.status(500).json({ message: error.message });
  }
};


export const generateQuestion = async (req, res) => {
  try {
    let { role, experience, mode, resumeText, projects, skills } = req.body

    role = role?.trim();
    experience = experience?.trim();
    mode = mode?.trim();

    if (!role || !experience || !mode) {
      return res.status(400).json({ message: "Role, Experience and Mode are required." })
    }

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

    const safeResume = resumeText?.trim() || "None";

    const userPrompt = `
    Role:${role}
    Experience:${experience}
    InterviewMode:${mode}
    Projects:${projectText}
    Skills:${skillsText},
    Resume:${safeResume}
    `;

    if (!userPrompt.trim()) {
      return res.status(400).json({
        message: "Prompt content is empty."
      });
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
           
      return res.status(500).json({
        message: "AI returned empty response."
      });

    }

    const questionsArray = aiResponse
      .split("\n")
      .map(q => q.trim())
      .filter(q => q.length > 0)
      .slice(0, 5);

    if (questionsArray.length === 0) {
      
      return res.status(500).json({
        message: "AI failed to generate questions."
      });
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
    return res.status(500).json({message:`failed to create interview ${error}`})
  }
}


export const submitAnswer = async (req, res) => {
  try {
    const { interviewId, questionIndex, answer, timeTaken } = req.body

    const interview = await Interview.findById(interviewId)
    const question = interview.questions[questionIndex]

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


    const parseConfig = {
      requiredKeys: ["confidence", "communication", "correctness", "finalScore", "feedback"],
      validateFn: (p) => {
        const numsOk = [p.confidence, p.communication, p.correctness, p.finalScore].every(
          (n) => typeof n === "number" && Number.isFinite(n)
        );
        if (!numsOk) return "Score fields (confidence, communication, correctness, finalScore) must be finite numbers.";
        if (typeof p.feedback !== "string" || !p.feedback.trim()) return "Field feedback must be a non-empty string.";
        return true;
      },
    };

    const retryResult = await retryParseJsonOnce(messages, parseConfig, (baseMessages) => {
      return [
        ...baseMessages,
        {
          role: "system",
          content:
            "Return ONLY valid JSON. No markdown. No trailing text. Do not include any explanation.",
        },
      ];
    });

    if (!retryResult.parsed) {
      return res.status(502).json({
        message: `AI returned invalid JSON: ${retryResult.error}`,
      });
    }

    const parsed = retryResult.parsed;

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
    const {interviewId} = req.body
    const interview = await Interview.findById(interviewId)
    if(!interview){
      return res.status(400).json({message:"failed to find Interview"})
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




