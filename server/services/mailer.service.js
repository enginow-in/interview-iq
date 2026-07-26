import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendInterviewSummary = async ({ toEmail, userName, report }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("Email env vars not set — skipping summary email.");
    return;
  }

  const { finalScore, confidence, communication, correctness, questionWiseScore, interviewId } = report;

  const questionsHtml = questionWiseScore
    .map(
      (q, i) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #f0f0f0;color:#374151">Q${i + 1}: ${q.question}</td>
        <td style="padding:10px;border-bottom:1px solid #f0f0f0;text-align:center;font-weight:bold;color:#059669">${q.score}/10</td>
        <td style="padding:10px;border-bottom:1px solid #f0f0f0;color:#6b7280;font-size:13px">${q.feedback}</td>
      </tr>`
    )
    .join("");

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#ffffff">
    
    <div style="background:#000000;padding:24px;border-radius:12px 12px 0 0;text-align:center">
      <h1 style="color:#ffffff;margin:0;font-size:22px">🤖 InterviewIQ.AI</h1>
      <p style="color:#9ca3af;margin:6px 0 0">Your Interview Summary</p>
    </div>

    <div style="padding:32px">
      <p style="color:#374151;font-size:16px">Hi <strong>${userName}</strong>,</p>
      <p style="color:#6b7280">Great job completing your interview! Here's how you did:</p>

      <div style="background:#f9fafb;border-radius:12px;padding:24px;margin:24px 0;text-align:center">
        <p style="margin:0;color:#6b7280;font-size:14px">Overall Score</p>
        <p style="margin:8px 0 0;font-size:48px;font-weight:bold;color:#059669">${finalScore}/10</p>
      </div>

      <div style="display:flex;gap:12px;margin:20px 0">
        <div style="flex:1;background:#eff6ff;border-radius:10px;padding:16px;text-align:center">
          <p style="margin:0;font-size:12px;color:#6b7280">Confidence</p>
          <p style="margin:4px 0 0;font-size:24px;font-weight:bold;color:#2563eb">${confidence}</p>
        </div>
        <div style="flex:1;background:#f0fdf4;border-radius:10px;padding:16px;text-align:center">
          <p style="margin:0;font-size:12px;color:#6b7280">Communication</p>
          <p style="margin:4px 0 0;font-size:24px;font-weight:bold;color:#059669">${communication}</p>
        </div>
        <div style="flex:1;background:#faf5ff;border-radius:10px;padding:16px;text-align:center">
          <p style="margin:0;font-size:12px;color:#6b7280">Correctness</p>
          <p style="margin:4px 0 0;font-size:24px;font-weight:bold;color:#7c3aed">${correctness}</p>
        </div>
      </div>

      <h3 style="color:#111827;margin:28px 0 12px">Question Breakdown</h3>
      <table style="width:100%;border-collapse:collapse;background:#f9fafb;border-radius:10px;overflow:hidden">
        <thead>
          <tr style="background:#f3f4f6">
            <th style="padding:10px;text-align:left;color:#6b7280;font-size:13px">Question</th>
            <th style="padding:10px;text-align:center;color:#6b7280;font-size:13px">Score</th>
            <th style="padding:10px;text-align:left;color:#6b7280;font-size:13px">Feedback</th>
          </tr>
        </thead>
        <tbody>${questionsHtml}</tbody>
      </table>

      <div style="text-align:center;margin:32px 0">
        <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/report/${interviewId}"
           style="background:#000000;color:#ffffff;padding:14px 32px;border-radius:50px;text-decoration:none;font-weight:bold;font-size:15px">
          View Full Report →
        </a>
      </div>

      <p style="color:#9ca3af;font-size:12px;text-align:center;margin-top:24px">
        InterviewIQ.AI — Practice smarter, get hired faster.
      </p>
    </div>
  </div>`;

  await transporter.sendMail({
    from: `"InterviewIQ.AI" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `Your Interview Report — Score: ${finalScore}/10`,
    html,
  });
};