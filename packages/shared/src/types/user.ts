export interface User {
  id: string;
  regionIds: string[];
  lineUserId: string;
  notifyEnabled: boolean;
  createdAt: string;
}

export interface UserRegion {
  userId: string;
  regionId: string;
  createdAt: string;
}
