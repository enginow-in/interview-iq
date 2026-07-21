import fs from "fs/promises";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { askAi } from "../services/openRouter.service.js";

const responseShape = `{
  "overallScore": 0,
  "atsCompatibilityScore": 0,
  "impactScore": 0,
  "keywordMatchScore": 0,
  "atsChecks": [{ "name": "string", "status": "pass|warning|fail", "detail": "string" }],
  "presentKeywords": ["string"],
  "missingKeywords": ["string"],
  "rewrittenBullets": [{ "original": "string", "rewritten": "string" }]
}`;

const parseJson = (value) => {
  const cleaned = value.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned.slice(cleaned.indexOf("{"), cleaned.lastIndexOf("}") + 1));
};

const extractPdfText = async (filePath) => {
  const buffer = await fs.readFile(filePath);
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
  let text = "";

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    text += `${content.items.map((item) => item.str).join(" ")}\n`;
  }

  return text.replace(/\s+/g, " ").trim();
};

export const analyzeResume = async (req, res) => {
  const uploadedPath = req.file?.path;

  try {
    if (req.file && req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ message: "Only PDF resumes are supported." });
    }

    const resumeText = uploadedPath
      ? await extractPdfText(uploadedPath)
      : String(req.body.resumeText || "").trim();
    const targetJobDescription = String(req.body.targetJobDescription || "").trim();
    const targetRole = String(req.body.targetRole || "").trim();

    if (!resumeText) {
      return res.status(400).json({ message: "Upload a PDF or provide resume text." });
    }

    const prompt = `Analyze this resume for ${targetRole || "the target role"}.
Compare it with this job description: ${targetJobDescription || "No job description supplied."}
Return only valid JSON matching this exact shape:
${responseShape}
Score every numeric field from 0 to 100. Identify practical ATS formatting issues, job-description keywords, and rewrite each weak resume bullet with an action verb and measurable impact where the source contains enough evidence. Never invent employers, dates, or metrics.

RESUME:\n${resumeText}`;

    const analysis = parseJson(await askAi([
      { role: "system", content: "You are an expert ATS resume reviewer." },
      { role: "user", content: prompt },
    ]));

    return res.status(200).json({
      ...analysis,
      source: { targetRole, targetJobDescription, resumeText },
    });
  } catch (error) {
    return res.status(500).json({ message: `Resume analysis failed: ${error.message}` });
  } finally {
    if (uploadedPath) {
      await fs.unlink(uploadedPath).catch(() => undefined);
    }
  }
};
