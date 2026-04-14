export type NotificationProviderType = "line" | "discord";

export interface User {
  id: string;
  regionIds: string[];
  provider: NotificationProviderType;
  providerUserId: string;
  notifyEnabled: boolean;
  createdAt: string;
}

export interface UserRegion {
  userId: string;
  regionId: string;
  createdAt: string;
}
