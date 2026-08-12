// models/Image.js
// Optional Mongoose model — persists uploaded image metadata in MongoDB.
// Wire this in if you want records to survive server restarts / be queryable.

const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // optional
  },
  { timestamps: true }
);

module.exports = mongoose.model("Image", imageSchema);
