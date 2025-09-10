import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { resumeText, jobDescription } = req.body;

  if (!resumeText || !jobDescription) {
    return res
      .status(400)
      .json({ error: "Missing resume text or job description." });
  }

  const prompt = `
  You are an AI resume analyzer.
  Return ONLY a valid JSON object with the following keys:
  - score (0-100)
  - matchedSkills (array of strings)
  - missingSkills (array of strings)
  - suggestions (array of strings)

  Resume:
  ${resumeText}

  Job Description:
  ${jobDescription}
  `;

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    let content = response.choices[0].message.content.trim();

    // Remove ```json ... ``` fences if present
    if (content.startsWith("```")) {
      content = content.replace(/```json|```/g, "").trim();
    }

    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (parseError) {
      console.error("⚠️ Failed to parse AI response, raw output:", content);
      return res
        .status(500)
        .json({ error: "Failed to parse AI response", raw: content });
    }

    res.status(200).json(parsed);
  } catch (err) {
    console.error("❌ AI analysis failed:", err);
    res.status(500).json({ error: "AI analysis failed" });
  }
}
