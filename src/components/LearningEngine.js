"use client";

import React, { useState } from "react";
import styles from "./LearningEngine.module.css";
import StudyPlanCard from "./StudyPlanCard";
import { Sparkles, Briefcase, FileText, Upload, GraduationCap } from "lucide-react";

const LEVELS = [
  "Beginner (0-2 years)",
  "Intermediate (3-5 years)",
  "Advanced (5+ years)"
];

const ROLES = [
  "AI Engineer",
  "Software Engineer",
  "Data Analyst",
  "Data Scientist",
  "Machine Learning Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "DevOps Engineer",
  "Cloud Architect"
];

export default function LearningEngine() {
  const [resume, setResume] = useState("");
  const [role, setRole] = useState(ROLES[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [studyPlan, setStudyPlan] = useState(null);
  const [error, setError] = useState(null);

  const [experienceLevel, setExperienceLevel] = useState(LEVELS[0]);
  const [file, setFile] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const minLength = 50;
    if (!file && (!resume.trim() || resume.trim().length < minLength)) {
      setError(`Please provide a proper resume or detailed skills description (at least ${minLength} characters), or upload your CV.`);
      return;
    }

    setIsLoading(true);
    setError(null);
    setStudyPlan(null);

    try {
      const formData = new FormData();
      formData.append("role", role);
    formData.append("experienceLevel", experienceLevel);
    if (file) {
      formData.append("file", file);
    } else {
      formData.append("resume", resume);
    }

    const response = await fetch("/api/generate-plan", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to generate plan");
    }

    const data = await response.json();
    setStudyPlan(data.plan);
  } catch (err) {
    console.error(err);
    setError(err.message || "An unexpected error occurred. Please check your API keys or try again.");
  } finally {
    setIsLoading(false);
  }
};

return (
  <div className={styles.container}>
    <div className={styles.header}>
      <h1 className={`${styles.title} text-gradient`}>Personalized Learning Engine</h1>
      <p className={styles.subtitle}>
        Bridge the gap between your current skills and real-time job market demands.
        Paste your resume, select your target role, and let AI generate your personalized week-by-week study plan.
      </p>
    </div>

    <form onSubmit={handleSubmit} className={styles.formSection}>
      <div className={styles.inputGroup}>
        <label className={styles.label}>
          <FileText size={20} className="text-gradient" />
          Your Resume / Current Skills
        </label>
        <div style={{ position: "relative" }}>
          <textarea
            className={styles.textarea}
            value={resume}
            onChange={(e) => setResume(e.target.value)}
            placeholder="Paste your resume, skills, or professional summary here..."
            disabled={isLoading || file}
          />
          <div style={{ position: "absolute", bottom: "15px", right: "15px", display: "flex", gap: "10px", alignItems: "center" }}>
            {file && <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{file.name}</span>}
            <label style={{ cursor: "pointer", background: "rgba(255, 255, 255, 0.1)", padding: "8px 12px", borderRadius: "6px", display: "flex", alignItems: "center", gap: "5px", fontSize: "14px", border: "1px solid rgba(255, 255, 255, 0.2)", transition: "all 0.2s ease" }} className="hover-glass">
              <Upload size={16} />
              Upload CV
              <input
                type="file"
                accept=".pdf,.txt"
                style={{ display: "none" }}
                onChange={(e) => setFile(e.target.files[0])}
                disabled={isLoading}
              />
            </label>
            {file && (
              <button type="button" onClick={() => setFile(null)} style={{ background: "transparent", color: "#ef4444", border: "none", cursor: "pointer", fontSize: "18px", fontWeight: "bold" }}>×</button>
            )}
          </div>
        </div>
      </div>

      <div className={styles.inputGroup}>
        <label className={styles.label}>
          <GraduationCap size={20} className="text-gradient" />
          Experience Level
        </label>
        <select
          className={styles.select}
          value={experienceLevel}
          onChange={(e) => setExperienceLevel(e.target.value)}
          disabled={isLoading}
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
      </div>

      <div className={styles.inputGroup}>
        <label className={styles.label}>
          <Briefcase size={20} className="text-gradient" />
          Target Role
        </label>
        <select
          className={styles.select}
          value={role}
          onChange={(e) => setRole(e.target.value)}
          disabled={isLoading}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className={styles.submitBtn}
          disabled={isLoading}
        >
          {isLoading ? (
            "Analyzing Market..."
          ) : (
            <>
              <Sparkles size={20} />
              Generate Study Plan
            </>
          )}
        </button>

        {error && (
          <div style={{ color: '#ef4444', marginTop: '1rem', background: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '8px' }}>
            <strong>Error:</strong> {error}
          </div>
        )}
      </div>
    </form>

    {isLoading && (
      <div className={styles.loadingSection}>
        <div className={styles.spinner}></div>
        <div className={styles.loadingText}>
          Comparing your profile against live {role} job requirements...
        </div>
      </div>
    )}

    {studyPlan && !isLoading && (
      <div className={styles.resultsSection}>
        <div className={styles.resultsHeader}>
          <h2 className={styles.resultsTitle}>Your Custom Study Plan</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Targeting: {role}</p>
        </div>

        <div className={styles.planGrid}>
          {studyPlan.map((weekData, index) => (
            <StudyPlanCard key={index} weekData={weekData} index={index} />
          ))}
        </div>
      </div>
    )}
  </div>
);
}
