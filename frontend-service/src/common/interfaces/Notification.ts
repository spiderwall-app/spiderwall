export type Notification = {
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  deliveries: Array<any>;
  created_at: string;
};
