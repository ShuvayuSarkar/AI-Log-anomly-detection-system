import React from 'react';
import type { LogStatistics } from '../types';
import styles from './StatisticsPanel.module.css';

interface StatisticsPanelProps {
  statistics: LogStatistics;
}

const StatisticsPanel: React.FC<StatisticsPanelProps> = ({ statistics }) => {
  const getTopClassifications = () => {
    return Object.entries(statistics.classificationBreakdown)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);
  };

  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>📊 System Statistics</h2>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>📝</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{statistics.totalLogs.toLocaleString()}</div>
            <div className={styles.statLabel}>Total Logs</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🚨</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{statistics.totalAnomalies.toLocaleString()}</div>
            <div className={styles.statLabel}>Anomalies Detected</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>📈</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>{statistics.anomalyPercentage.toFixed(2)}%</div>
            <div className={styles.statLabel}>Anomaly Rate</div>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🕐</div>
          <div className={styles.statContent}>
            <div className={styles.statValue}>
              {new Date(statistics.lastUpdated).toLocaleTimeString()}
            </div>
            <div className={styles.statLabel}>Last Updated</div>
          </div>
        </div>
      </div>

      <div className={styles.detailsGrid}>
        <div className={styles.detailCard}>
          <h3 className={styles.detailTitle}>Severity Breakdown</h3>
          <div className={styles.severityList}>
            <div className={styles.severityItem}>
              <span className={styles.severityLabel}>
                <span className={styles.severityDot} style={{ background: '#e53e3e' }} />
                Critical
              </span>
              <span className={styles.severityValue}>{statistics.severityBreakdown.critical}</span>
            </div>
            <div className={styles.severityItem}>
              <span className={styles.severityLabel}>
                <span className={styles.severityDot} style={{ background: '#dd6b20' }} />
                High
              </span>
              <span className={styles.severityValue}>{statistics.severityBreakdown.high}</span>
            </div>
            <div className={styles.severityItem}>
              <span className={styles.severityLabel}>
                <span className={styles.severityDot} style={{ background: '#d69e2e' }} />
                Medium
              </span>
              <span className={styles.severityValue}>{statistics.severityBreakdown.medium}</span>
            </div>
            <div className={styles.severityItem}>
              <span className={styles.severityLabel}>
                <span className={styles.severityDot} style={{ background: '#38a169' }} />
                Low
              </span>
              <span className={styles.severityValue}>{statistics.severityBreakdown.low}</span>
            </div>
          </div>
        </div>

        <div className={styles.detailCard}>
          <h3 className={styles.detailTitle}>Top Classifications</h3>
          <div className={styles.classificationList}>
            {getTopClassifications().map(([classification, count]) => (
              <div key={classification} className={styles.classificationItem}>
                <span className={styles.classificationLabel}>{classification}</span>
                <span className={styles.classificationValue}>{count}</span>
              </div>
            ))}
            {getTopClassifications().length === 0 && (
              <p className={styles.emptyMessage}>No classifications yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatisticsPanel;
