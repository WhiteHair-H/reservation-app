export type Department =
  | "내과"
  | "외과"
  | "정형외과"
  | "피부과"
  | "이비인후과"
  | "안과"
  | "신경과"
  | "소화기내과";

export interface Doctor {
  id: string;
  name: string;
  department: Department;
  specialty: string;
  imageInitial: string;
}

export interface TimeSlot {
  id: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  isAvailable: boolean;
}

export interface SuggestedAppointment {
  slot: TimeSlot;
  doctor: Doctor;
  reason: string;
  urgencyMatch: "높음" | "보통" | "낮음";
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface InquiryAnalysis {
  department: Department;
  urgency: "긴급" | "일반" | "정기";
  keywords: string[];
  summary: string;
  needsMoreInfo: boolean;
  followUpQuestion?: string;
}

export type AppStep = "inquiry" | "schedule" | "suggestion" | "confirmed";
