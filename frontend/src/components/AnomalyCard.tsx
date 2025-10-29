import React from 'react';
import type { AnomalyAlert } from '../types';
import styles from './AnomalyCard.module.css';

interface AnomalyCardProps {
  anomaly: AnomalyAlert;
}

const AnomalyCard: React.FC<AnomalyCardProps> = ({ anomaly }) => {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '#e53e3e';
      case 'high':
        return '#dd6b20';
      case 'medium':
        return '#d69e2e';
      case 'low':
        return '#38a169';
      default:
        return '#4a5568';
    }
  };

  const getClassificationIcon = (classification: string) => {
    switch (classification) {
      case 'Potential SQLi Attack':
        return '⚠️';
      case 'Anomaly':
        return '🔴';
      case 'Error':
        return '❌';
      case 'Warning':
        return '⚡';
      default:
        return 'ℹ️';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div 
      className={styles.card}
      style={{ borderLeftColor: getSeverityColor(anomaly.severity) }}
    >
      <div className={styles.header}>
        <div className={styles.classification}>
          <span className={styles.icon}>{getClassificationIcon(anomaly.classification)}</span>
          <span className={styles.label}>{anomaly.classification}</span>
        </div>
        <span 
          className={styles.severityBadge}
          style={{ backgroundColor: getSeverityColor(anomaly.severity) }}
        >
          {anomaly.severity.toUpperCase()}
        </span>
      </div>

      <div className={styles.content}>
        <div className={styles.log}>
          <code>{anomaly.log}</code>
        </div>
      </div>

      <div className={styles.footer}>
        <div className={styles.metadata}>
          <span className={styles.source}>
            📦 {anomaly.source}
          </span>
          <span className={styles.confidence}>
            🎯 Confidence: {(anomaly.confidence * 100).toFixed(1)}%
          </span>
        </div>
        <span className={styles.timestamp}>
          🕐 {formatTimestamp(anomaly.timestamp)}
        </span>
      </div>
    </div>
  );
};

export default AnomalyCard;
