export interface Player {
  id: string;
  email: string;
  username: string;
  createdAt: Date;
  personalBalance: number;
  companyId: string | null;
  virtualAirlineId: string | null;
  currentAirportIcao: string | null;
  lastSeenAt: Date | null;
}
