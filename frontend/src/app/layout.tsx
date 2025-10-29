import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Log Anomaly Detection',
  description: 'Real-time log anomaly detection powered by AI',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
