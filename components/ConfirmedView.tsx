"use client";

import { TimeSlot, InquiryAnalysis } from "@/lib/types";
import { getDoctorById } from "@/lib/appointments";

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
}

interface Props {
  slot: TimeSlot;
  doctorId: string;
  patientName: string;
  analysis: InquiryAnalysis;
  onReset: () => void;
}

export default function ConfirmedView({ slot, doctorId, patientName, analysis, onReset }: Props) {
  const doctor = getDoctorById(doctorId);
  const confirmNumber = `R${Date.now().toString().slice(-6)}`;

  return (
    <div className="flex flex-col items-center justify-center h-full px-6 text-center">
      <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-4 animate-bounce-once">
        <svg className="w-10 h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h2 className="text-xl font-bold text-gray-800 mb-1">예약이 완료되었습니다!</h2>
      <p className="text-sm text-gray-500 mb-6">예약 확인번호: <strong className="text-blue-600">{confirmNumber}</strong></p>

      <div className="w-full bg-white border border-gray-200 rounded-2xl p-4 shadow-sm mb-6 text-left space-y-3">
        <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
            {doctor?.imageInitial}
          </div>
          <div>
            <div className="font-bold text-gray-800">{doctor?.name} 선생님</div>
            <div className="text-xs text-gray-500">{doctor?.specialty}</div>
          </div>
          <span className="ml-auto text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
            {analysis.department}
          </span>
        </div>

        {[
          { label: "환자명", value: patientName },
          { label: "진료일", value: formatDate(slot.date) },
          { label: "진료시간", value: slot.time },
          { label: "긴급도", value: analysis.urgency },
          { label: "증상", value: analysis.summary },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between text-sm">
            <span className="text-gray-500">{label}</span>
            <span className="font-medium text-gray-800">{value}</span>
          </div>
        ))}
      </div>

      <div className="w-full bg-amber-50 border border-amber-200 rounded-xl p-3 mb-6 text-left">
        <p className="text-xs text-amber-800 font-semibold mb-1">예약 전 안내사항</p>
        <ul className="text-xs text-amber-700 space-y-0.5 list-disc list-inside">
          <li>진료 10분 전 도착을 권장합니다</li>
          <li>신분증 및 보험카드를 지참해 주세요</li>
          <li>취소 시 24시간 전 연락 바랍니다</li>
        </ul>
      </div>

      <button
        onClick={onReset}
        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors"
      >
        새 예약 시작하기
      </button>
    </div>
  );
}
