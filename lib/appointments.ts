import { Doctor, TimeSlot, Department } from "./types";

export const DOCTORS: Doctor[] = [
  { id: "d1", name: "김철수", department: "내과", specialty: "당뇨·고혈압·일반내과", imageInitial: "김" },
  { id: "d2", name: "이영희", department: "내과", specialty: "호흡기·감염내과", imageInitial: "이" },
  { id: "d3", name: "박민준", department: "외과", specialty: "복부·소화기외과", imageInitial: "박" },
  { id: "d4", name: "최지영", department: "외과", specialty: "유방·갑상선외과", imageInitial: "최" },
  { id: "d5", name: "정수호", department: "정형외과", specialty: "척추·관절", imageInitial: "정" },
  { id: "d6", name: "한지민", department: "정형외과", specialty: "스포츠·외상", imageInitial: "한" },
  { id: "d7", name: "강다은", department: "피부과", specialty: "아토피·여드름·미용", imageInitial: "강" },
  { id: "d8", name: "임성현", department: "피부과", specialty: "건선·탈모", imageInitial: "임" },
  { id: "d9", name: "윤재원", department: "이비인후과", specialty: "코·부비동·인후", imageInitial: "윤" },
  { id: "d10", name: "오수빈", department: "이비인후과", specialty: "귀·청각·어지럼증", imageInitial: "오" },
  { id: "d11", name: "서태양", department: "안과", specialty: "백내장·라식", imageInitial: "서" },
  { id: "d12", name: "남궁민", department: "안과", specialty: "망막·녹내장", imageInitial: "남" },
  { id: "d13", name: "조미래", department: "신경과", specialty: "두통·뇌졸중", imageInitial: "조" },
  { id: "d14", name: "황준혁", department: "소화기내과", specialty: "위·대장내시경", imageInitial: "황" },
];

const TIMES = ["09:00", "09:30", "10:00", "10:30", "11:00", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"];

function getBusinessDays(startDate: Date, count: number): string[] {
  const days: string[] = [];
  const d = new Date(startDate);
  while (days.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      days.push(d.toISOString().slice(0, 10));
    }
    d.setDate(d.getDate() + 1);
  }
  return days;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

export function generateSlots(): TimeSlot[] {
  const slots: TimeSlot[] = [];
  const days = getBusinessDays(new Date("2026-06-03"), 10);

  DOCTORS.forEach((doctor, di) => {
    days.forEach((date, dateIdx) => {
      TIMES.forEach((time, timeIdx) => {
        const seed = di * 1000 + dateIdx * 100 + timeIdx;
        const isAvailable = seededRandom(seed) > 0.35;
        slots.push({
          id: `${doctor.id}-${date}-${time}`,
          doctorId: doctor.id,
          date,
          time,
          isAvailable,
        });
      });
    });
  });

  return slots;
}

export const ALL_SLOTS: TimeSlot[] = generateSlots();

export function getSlotsByDepartment(department: Department): TimeSlot[] {
  const doctorIds = DOCTORS.filter((d) => d.department === department).map((d) => d.id);
  return ALL_SLOTS.filter((s) => doctorIds.includes(s.doctorId) && s.isAvailable);
}

export function getDoctorById(id: string): Doctor | undefined {
  return DOCTORS.find((d) => d.id === id);
}

export function getDoctorsByDepartment(department: Department): Doctor[] {
  return DOCTORS.filter((d) => d.department === department);
}

export const DEPARTMENT_KEYWORDS: Record<Department, string[]> = {
  내과: ["감기", "발열", "기침", "당뇨", "고혈압", "혈압", "피로", "식욕", "체중", "호흡", "폐", "열"],
  외과: ["맹장", "탈장", "복통", "수술", "혹", "종양", "절개"],
  정형외과: ["허리", "무릎", "관절", "골절", "뼈", "디스크", "어깨", "손목", "발목", "척추", "근육통"],
  피부과: ["피부", "여드름", "두드러기", "가려움", "건선", "탈모", "발진", "습진", "아토피"],
  이비인후과: ["귀", "코", "목", "인후", "비염", "축농증", "편도", "어지럼", "청력", "콧물", "재채기"],
  안과: ["눈", "시력", "충혈", "안구", "눈물", "시야", "각막", "망막"],
  신경과: ["두통", "편두통", "어지럼증", "마비", "손발저림", "기억력", "뇌"],
  소화기내과: ["소화", "위", "장", "설사", "변비", "속쓰림", "구역", "구토", "대장", "내시경"],
};

export const DEPARTMENTS: Department[] = [
  "내과", "외과", "정형외과", "피부과", "이비인후과", "안과", "신경과", "소화기내과",
];
