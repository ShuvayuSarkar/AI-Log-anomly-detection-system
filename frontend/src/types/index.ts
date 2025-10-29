export interface AnomalyAlert {
  id: string;
  timestamp: string;
  source: string;
  log: string;
  classification: string;
  confidence: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface LogStatistics {
  totalLogs: number;
  totalAnomalies: number;
  anomalyPercentage: number;
  classificationBreakdown: {
    [key: string]: number;
  };
  severityBreakdown: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  lastUpdated: string;
}
