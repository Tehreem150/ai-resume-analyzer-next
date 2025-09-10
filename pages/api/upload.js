import formidable from "formidable";
import fs from "fs";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const form = formidable({ multiples: false });

  form.parse(req, async (err, fields, files) => {
    if (err) {
      console.error("❌ Upload error:", err);
      return res.status(500).json({ error: "File upload failed" });
    }

    try {
      const uploadedFile = Array.isArray(files.resume)
        ? files.resume[0]
        : files.resume;

      if (!uploadedFile) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const filePath = uploadedFile.filepath;
      const ext = uploadedFile.originalFilename.split(".").pop().toLowerCase();

      let extractedText = "";

      if (ext === "pdf") {
        const dataBuffer = fs.readFileSync(filePath);
        const pdfData = await pdfParse(dataBuffer);
        extractedText = pdfData.text;
      } else if (ext === "docx") {
        const dataBuffer = fs.readFileSync(filePath);
        const result = await mammoth.extractRawText({ buffer: dataBuffer });
        extractedText = result.value;
      } else {
        return res.status(400).json({ error: "Unsupported file type" });
      }

      return res.status(200).json({
        message: "✅ Resume uploaded and text extracted successfully",
        filename: uploadedFile.originalFilename,
        size: uploadedFile.size,
        text: extractedText.trim().slice(0, 2000), // limit text size for now
      });
    } catch (error) {
      console.error("❌ Processing error:", error);
      return res.status(500).json({ error: "Failed to process file" });
    }
  });
}
