"use client";

import React from "react";
import styles from "./StudyPlanCard.module.css";
import { Calendar, CheckCircle2, ExternalLink, PlayCircle } from "lucide-react";

export default function StudyPlanCard({ weekData, index }) {
  const { week, focus, description, topics, resources } = weekData;

  return (
    <div className={`glass-panel ${styles.card}`}>
      <div className={styles.cardHeader}>
        <div className={styles.weekTitle}>
          <Calendar size={24} className="text-gradient" />
          Week {week || index + 1}
        </div>
        <div className={styles.focusArea}>{focus}</div>
      </div>

      <p className={styles.description}>{description}</p>

      <ul className={styles.topicsList}>
        {topics && topics.map((topic, i) => (
          <li key={i} className={styles.topicItem}>
            <CheckCircle2 size={20} className={styles.topicIcon} />
            <span>{topic}</span>
          </li>
        ))}
      </ul>

      {resources && resources.length > 0 && (
        <div className={styles.resourcesSection}>
          <div className={styles.resourcesTitle}>Recommended Resources</div>
          <div className={styles.resourceLinks}>
            {resources.map((resource, i) => {
              const isVideo = resource.url.includes("youtube.com") || resource.url.includes("youtu.be");
              return (
                <a
                  key={i}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.resourceLink}
                >
                  {isVideo ? <PlayCircle size={16} color="#ff0000" /> : <ExternalLink size={16} />}
                  {resource.title}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
