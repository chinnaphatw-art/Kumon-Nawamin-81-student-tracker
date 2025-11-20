export enum DevelopmentCategory {
  DAILY_OBSERVATION = "สังเกตรายวัน",
  PROBLEM_SOLUTION = "ปัญหา/แก้ไข",
  ASSESSMENT = "ประเมินพัฒนาการ",
  PARENT_COMMUNICATION = "สื่อสารผู้ปกครอง",
  LESSON_PLAN = "แผนการสอน",
  OTHER = "อื่นๆ"
}

export enum EvaluationLevel {
  EXCELLENT = "ดีมาก",
  GOOD = "ดี",
  FAIR = "พอใช้",
  IMPROVE = "ปรับปรุง"
}

export interface Student {
  id: string;
  name: string;
}

export interface Teacher {
  id: string;
  name: string;
}

export interface StudentEntry {
  id: string;
  studentId: string;
  studentName: string;
  teacherName: string;
  date: string;
  category: DevelopmentCategory;
  evaluation: EvaluationLevel;
  observation: string;
  nextSteps: string;
  synced: boolean;
}

export interface GoogleSheetConfig {
  scriptUrl: string;
  isConfigured: boolean;
}