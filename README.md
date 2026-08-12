# MERN Image Upload Feature

A full-stack image upload application built using the MERN stack. The project allows users to upload, preview, display, and delete images with a React frontend and an Express/MongoDB backend.

## 🚀 Features

- Upload single images
- Upload multiple images
- Drag-and-drop image selection
- Image preview before uploading
- Upload progress indicator
- Image gallery
- Delete uploaded images
- File type validation
- 5 MB file-size limit
- MongoDB storage for image metadata
- Multer-based file handling

## 🛠️ Technologies Used

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- Multer
- Mongoose
- MongoDB
- dotenv
- CORS

## 📁 Project Structure

```text
image-upload-feature/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   └── ImageUpload.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── models/
│   │   └── Image.js
│   ├── uploads/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── .gitignore
└── README.md
