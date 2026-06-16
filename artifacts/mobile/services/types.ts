export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: "PATIENT" | "ADMIN";
  profileImage?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Department {
  _id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export interface Doctor {
  _id: string;
  departmentId: Department | string;
  name: string;
  qualification: string;
  experience: number;
  fee: number;
  bio: string;
  image?: string;
  rating: number;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
}

export type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export interface Appointment {
  _id: string;
  patientId: User | string;
  doctorId: Doctor | string;
  departmentId: Department | string;
  appointmentDate: string;
  appointmentTime: string;
  status: AppointmentStatus;
  notes?: string;
  createdAt: string;
}

export interface AppointmentStats {
  total: number;
  upcoming: number;
  completed: number;
  cancelled: number;
  today: number;
}

export interface Notification {
  _id: string;
  title: string;
  message: string;
  recipientType: "ALL" | "PATIENT" | "ADMIN";
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface PaginatedResponse<T> {
  appointments: T[];
  total: number;
  page: number;
  limit: number;
}
