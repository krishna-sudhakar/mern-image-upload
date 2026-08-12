import React from "react";
import ImageUpload from "./components/ImageUpload.jsx";

export default function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>MERN Image Upload</h1>
        <p>MongoDB · Express · React · Node — Multer-powered uploads</p>
      </header>
      <main>
        <ImageUpload />
      </main>
    </div>
  );
}
