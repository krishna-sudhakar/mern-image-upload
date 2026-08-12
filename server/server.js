// server.js
// MERN Image Upload Feature — Backend (Express + Multer)

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const Image = require("./models/Image");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/image-upload-app";

// ---- Connect to MongoDB ----
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("MongoDB connected:", MONGO_URI))
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    console.error(
      "Make sure MongoDB is running locally, or set MONGO_URI in server/.env"
    );
  });

// ---- Ensure uploads directory exists ----
const UPLOAD_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());

// Serve uploaded images statically so the frontend can display them
app.use("/uploads", express.static(UPLOAD_DIR));

// ---- Multer storage configuration ----
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // unique-timestamp-originalname to avoid collisions
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, "_"); // sanitize filename
    cb(null, `${base}-${uniqueSuffix}${ext}`);
  },
});

// ---- File filter: only accept image mime types ----
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extValid = allowedTypes.test(
    path.extname(file.originalname).toLowerCase()
  );
  const mimeValid = allowedTypes.test(file.mimetype);

  if (extValid && mimeValid) {
    cb(null, true);
  } else {
    cb(new Error("Only image files (jpeg, jpg, png, gif, webp) are allowed"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// ---- Single image upload endpoint ----
// Field name expected from the frontend form: "image"
app.post("/api/upload", (req, res) => {
  upload.single("image")(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ success: false, message: err.message });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "No file uploaded" });
    }

    const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${
      req.file.filename
    }`;

    const fileDoc = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      url: fileUrl,
    };

    try {
      const saved = await Image.create(fileDoc);
      return res.status(201).json({
        success: true,
        message: "Image uploaded successfully",
        file: saved,
      });
    } catch (dbErr) {
      // File is already saved to disk even if the DB write fails;
      // still return success for the upload but flag the DB issue.
      console.error("MongoDB save error:", dbErr.message);
      return res.status(201).json({
        success: true,
        message: "Image uploaded (file saved, but metadata DB write failed)",
        file: fileDoc,
      });
    }
  });
});

// ---- Multiple image upload endpoint (optional, up to 5 files) ----
app.post("/api/upload-multiple", (req, res) => {
  upload.array("images", 5)(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ success: false, message: err.message });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (!req.files || req.files.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No files uploaded" });
    }

    const fileDocs = req.files.map((file) => ({
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      url: `${req.protocol}://${req.get("host")}/uploads/${file.filename}`,
    }));

    try {
      const saved = await Image.insertMany(fileDocs);
      return res.status(201).json({
        success: true,
        message: "Images uploaded successfully",
        files: saved,
      });
    } catch (dbErr) {
      console.error("MongoDB insertMany error:", dbErr.message);
      return res.status(201).json({
        success: true,
        message: "Images uploaded (files saved, but metadata DB write failed)",
        files: fileDocs,
      });
    }
  });
});

// ---- List all uploaded images (from MongoDB, newest first) ----
app.get("/api/images", async (req, res) => {
  try {
    const images = await Image.find().sort({ createdAt: -1 });
    res.json({ success: true, images });
  } catch (err) {
    console.error("MongoDB find error:", err.message);
    res
      .status(500)
      .json({ success: false, message: "Unable to fetch images from DB" });
  }
});

// ---- Delete an uploaded image (removes file from disk + record from DB) ----
app.delete("/api/images/:filename", async (req, res) => {
  const filePath = path.join(UPLOAD_DIR, req.params.filename);

  fs.unlink(filePath, async (err) => {
    if (err && err.code !== "ENOENT") {
      // ENOENT (already gone) is fine to continue past; anything else, bail
      return res
        .status(500)
        .json({ success: false, message: "Failed to delete file from disk" });
    }

    try {
      const deleted = await Image.findOneAndDelete({
        filename: req.params.filename,
      });
      if (!deleted) {
        return res
          .status(404)
          .json({ success: false, message: "No matching record in DB" });
      }
      res.json({ success: true, message: "Image deleted" });
    } catch (dbErr) {
      console.error("MongoDB delete error:", dbErr.message);
      res
        .status(500)
        .json({ success: false, message: "Failed to delete DB record" });
    }
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
