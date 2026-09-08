export type Role = "director" | "teacher";
export type StudentStatus = "active" | "archived";
export type LessonKind = "regular" | "makeup";
export type LessonStatus = "done" | "void";
export type PayMethod = "card" | "cash";

export type Profile = {
  id: string;
  role: Role;
  name: string;
  loginId: string;
};

export type Student = {
  id: string;
  name: string;
  phone: string;
  guardianPhone: string;
  photoUrl: string;
  memo: string;
  teacherId: string;
  status: StudentStatus;
};

export type Pass = {
  id: string;
  studentId: string;
  teacherId: string;
  months: 1 | 2 | 3 | 6 | 12;
  totalLessons: number;
  paidOn: string;
  startOn: string;
  endOn: string;
  paidAmount: number;
  payMethod: PayMethod;
  memo: string;
  status: "active" | "held" | "expired" | "cancelled";
};

export type Lesson = {
  id: string;
  passId: string;
  studentId: string;
  teacherId: string;
  taughtAt: string;
  kind: LessonKind;
  status: LessonStatus;
  content: string;
  note: string;
};

export type Hold = {
  id: string;
  passId: string;
  days: number;
  startOn: string;
  endOn: string;
  createdBy: string;
};

export type Schedule = {
  id: string;
  studentId: string;
  teacherId: string;
  weekday: number;
  startTime: string;
  room: string;
  active: boolean;
};

export type AcademySettings = {
  rooms: string[];
  fees: Record<"1" | "2" | "3" | "6" | "12", number>;
  openWeekdays: number[];
};
