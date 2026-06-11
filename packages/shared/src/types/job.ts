export type JobType = "cargo" | "passenger" | "mission" | "humanitarian" | "charter" | "recon";
export type JobStatus = "available" | "accepted" | "in_progress" | "completed" | "expired" | "failed";

export interface Job {
  id: string;
  type: JobType;
  status: JobStatus;
  originIcao: string;
  destinationIcao: string;
  payoutCash: number;
  payoutReputation: number;
  weightKg: number | null;
  passengerCount: number | null;
  expiresAt: Date | null;
  acceptedByCompanyId: string | null;
  acceptedByPlayerId: string | null;
  createdAt: Date;
}
