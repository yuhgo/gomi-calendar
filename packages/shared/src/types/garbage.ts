export interface GarbageType {
  id: string;
  regionId: string;
  name: string;
  color: string;
}

export interface GarbageSchedule {
  id: string;
  regionId: string;
  garbageTypeId: string;
  date: string; // YYYY-MM-DD
}
