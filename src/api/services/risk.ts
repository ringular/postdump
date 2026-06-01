// ============================================================
// Risk Classification API Service
// ============================================================
import { post } from './api';

export interface RiskClassification {
  draftId: string;
  riskScore: number;       // 0-100
  riskFlags: string[];     // e.g. ["clickbait", "overly-promotional"]
  explanation: string;
}

export async function classifyDraftRisk(draftId: string): Promise<RiskClassification> {
  return post<RiskClassification>(`/risk/${draftId}/classify-risk`);
}

/**
 * Human-readable risk level from score.
 */
export function riskLevel(score: number): { label: string; color: string; icon: string } {
  if (score <= 15) return { label: 'Safe', color: '#22c55e', icon: '🟢' };
  if (score <= 30) return { label: 'Low Risk', color: '#eab308', icon: '🟡' };
  if (score <= 60) return { label: 'Moderate Risk', color: '#f97316', icon: '🟠' };
  if (score <= 80) return { label: 'High Risk', color: '#ef4444', icon: '🔴' };
  return { label: 'Severe', color: '#dc2626', icon: '⛔' };
}
