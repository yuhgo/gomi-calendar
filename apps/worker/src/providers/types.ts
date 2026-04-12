export interface NotificationMessage {
  title: string;
  body: string;
  calendarPdfUrl?: string;
}

export interface NotificationResult {
  success: boolean;
  error?: string;
}

export interface NotificationProvider {
  send(userId: string, message: NotificationMessage): Promise<NotificationResult>;
}
