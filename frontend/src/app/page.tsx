'use client';

import { useEffect, useState } from 'react';
import { trpc } from '../utils/trpc';
import type { AnomalyAlert, LogStatistics } from '../types';
import AnomalyCard from '../components/AnomalyCard';
import StatisticsPanel from '../components/StatisticsPanel';
import styles from './page.module.css';

export default function Home() {
  const [anomalies, setAnomalies] = useState<AnomalyAlert[]>([]);
  const [statistics, setStatistics] = useState<LogStatistics | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Subscribe to anomalies
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    const subscribe = async () => {
      try {
        console.log('Subscribing to anomalies...');
        
        unsubscribe = trpc.onAnomaly.subscribe(undefined, {
          onData: (anomaly: AnomalyAlert) => {
            console.log('Received anomaly:', anomaly);
            setAnomalies((prev) => [anomaly, ...prev].slice(0, 50)); // Keep last 50
            setIsConnected(true);
          },
          onError: (err) => {
            console.error('Subscription error:', err);
            setIsConnected(false);
          },
        });

        setIsConnected(true);
      } catch (err) {
        console.error('Failed to subscribe:', err);
        setIsConnected(false);
      }
    };

    subscribe();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  // Fetch statistics periodically
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const stats = await trpc.getStatistics.query();
        setStatistics(stats);
      } catch (err) {
        console.error('Failed to fetch statistics:', err);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 10000); // Every 10 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>
          🔍 Real-Time AI Log Anomaly Detection
        </h1>
        <div className={styles.statusBadge}>
          <span className={`${styles.statusDot} ${isConnected ? styles.connected : styles.disconnected}`} />
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </header>

      <main className={styles.main}>
        {statistics && <StatisticsPanel statistics={statistics} />}

        <section className={styles.anomaliesSection}>
          <div className={styles.sectionHeader}>
            <h2>🚨 Live Anomaly Feed</h2>
            <span className={styles.anomalyCount}>
              {anomalies.length} anomal{anomalies.length === 1 ? 'y' : 'ies'}
            </span>
          </div>

          <div className={styles.anomaliesList}>
            {anomalies.length === 0 ? (
              <div className={styles.emptyState}>
                <p>No anomalies detected yet.</p>
                <p className={styles.emptyStateSubtext}>
                  The system is monitoring logs in real-time...
                </p>
              </div>
            ) : (
              anomalies.map((anomaly, index) => (
                <AnomalyCard key={`${anomaly.id}-${index}`} anomaly={anomaly} />
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
