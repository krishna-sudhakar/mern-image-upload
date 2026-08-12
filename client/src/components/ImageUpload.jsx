// ImageUpload.jsx
// MERN Image Upload Feature — Frontend (React)
// Handles: file selection, client-side preview, upload to backend,
// upload progress, and displaying previously uploaded images.

import React, { useState, useEffect, useRef, useCallback } from "react";

// Relative paths — Vite's dev server proxies /api and /uploads to the
// Express backend (see vite.config.js), and in production both are served
// from the same origin. No hardcoded host needed.
const API_BASE_URL = "";

export default function ImageUpload() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [images, setImages] = useState([]); // previously uploaded images
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // ---- Fetch previously uploaded images on mount ----
  const fetchImages = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/images`);
      const data = await res.json();
      if (data.success) setImages(data.images);
    } catch (err) {
      console.error("Failed to fetch images:", err);
    }
  }, []);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  // ---- Clean up object URL when component unmounts or file changes ----
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateAndSetFile = (file) => {
    setError("");
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG, GIF, or WEBP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("File must be smaller than 5MB.");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e) => {
    validateAndSetFile(e.target.files[0]);
  };

  // ---- Drag and drop handlers ----
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  // ---- Upload using XMLHttpRequest to get progress events ----
  const handleUpload = () => {
    if (!selectedFile) {
      setError("Please choose an image first.");
      return;
    }
    setUploading(true);
    setProgress(0);
    setError("");

    const formData = new FormData();
    formData.append("image", selectedFile);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/api/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      setUploading(false);
      try {
        const response = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && response.success) {
          setImages((prev) => [...prev, response.file]);
          resetSelection();
        } else {
          setError(response.message || "Upload failed.");
        }
      } catch {
        setError("Unexpected server response.");
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setError("Network error during upload.");
    };

    xhr.send(formData);
  };

  const resetSelection = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDelete = async (filename) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/images/${filename}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setImages((prev) => prev.filter((img) => img.filename !== filename));
      }
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Image Upload</h2>

      {/* Drop zone / file picker */}
      <div
        style={{
          ...styles.dropZone,
          borderColor: dragActive ? "#4f46e5" : "#cbd5e1",
          backgroundColor: dragActive ? "#eef2ff" : "#f8fafc",
        }}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />
        <p style={styles.dropText}>
          {selectedFile
            ? selectedFile.name
            : "Click or drag an image here to upload"}
        </p>
      </div>

      {error && <p style={styles.error}>{error}</p>}

      {/* Preview of selected (not-yet-uploaded) image */}
      {previewUrl && (
        <div style={styles.previewBox}>
          <img src={previewUrl} alt="Preview" style={styles.previewImg} />
          <div style={styles.previewActions}>
            <button
              style={styles.uploadBtn}
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? `Uploading... ${progress}%` : "Upload"}
            </button>
            <button
              style={styles.cancelBtn}
              onClick={resetSelection}
              disabled={uploading}
            >
              Cancel
            </button>
          </div>
          {uploading && (
            <div style={styles.progressTrack}>
              <div style={{ ...styles.progressFill, width: `${progress}%` }} />
            </div>
          )}
        </div>
      )}

      {/* Gallery of uploaded images */}
      <h3 style={styles.subheading}>Uploaded Images</h3>
      {images.length === 0 ? (
        <p style={styles.empty}>No images uploaded yet.</p>
      ) : (
        <div style={styles.gallery}>
          {images.map((img) => (
            <div key={img.filename} style={styles.galleryItem}>
              <img src={img.url} alt={img.originalName || img.filename} style={styles.galleryImg} />
              <button
                style={styles.deleteBtn}
                onClick={() => handleDelete(img.filename)}
                title="Delete image"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: 640,
    margin: "0 auto",
    padding: 24,
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  heading: { fontSize: 24, fontWeight: 700, marginBottom: 16 },
  subheading: { fontSize: 18, fontWeight: 600, marginTop: 32, marginBottom: 12 },
  dropZone: {
    border: "2px dashed #cbd5e1",
    borderRadius: 12,
    padding: 32,
    textAlign: "center",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },
  dropText: { color: "#475569", fontSize: 14, margin: 0 },
  error: { color: "#dc2626", fontSize: 14, marginTop: 8 },
  previewBox: {
    marginTop: 16,
    padding: 16,
    border: "1px solid #e2e8f0",
    borderRadius: 12,
  },
  previewImg: {
    maxWidth: "100%",
    maxHeight: 300,
    borderRadius: 8,
    display: "block",
    margin: "0 auto 12px",
    objectFit: "contain",
  },
  previewActions: { display: "flex", gap: 8, justifyContent: "center" },
  uploadBtn: {
    background: "#4f46e5",
    color: "#fff",
    border: "none",
    padding: "8px 20px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
  },
  cancelBtn: {
    background: "#f1f5f9",
    color: "#334155",
    border: "none",
    padding: "8px 20px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
  },
  progressTrack: {
    marginTop: 12,
    height: 6,
    background: "#e2e8f0",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "#4f46e5",
    transition: "width 0.2s ease",
  },
  empty: { color: "#94a3b8", fontSize: 14 },
  gallery: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
    gap: 12,
  },
  galleryItem: { position: "relative", borderRadius: 8, overflow: "hidden" },
  galleryImg: {
    width: "100%",
    height: 120,
    objectFit: "cover",
    display: "block",
    borderRadius: 8,
  },
  deleteBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    background: "rgba(0,0,0,0.6)",
    color: "#fff",
    border: "none",
    borderRadius: "50%",
    width: 24,
    height: 24,
    cursor: "pointer",
    fontSize: 14,
    lineHeight: "24px",
    padding: 0,
  },
};
