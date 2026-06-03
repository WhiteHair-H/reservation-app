"use client";

import { useState } from "react";
import { TimeSlot, Doctor, Department, InquiryAnalysis } from "@/lib/types";
import { getDoctorsByDepartment, getSlotsByDepartment, getDoctorById } from "@/lib/appointments";

const DAY_LABELS = ["월", "화", "수", "목", "금"];

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const dayOfWeek = DAY_LABELS[d.getDay() - 1] || "?";
  return { month, day, dayOfWeek };
}

interface Props {
  analysis: InquiryAnalysis;
  onSelectSlots: (selected: TimeSlot[]) => void;
}

export default function ScheduleView({ analysis, onSelectSlots }: Props) {
  const [selectedDoctor, setSelectedDoctor] = useState<string | "all">("all");
  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set());

  const doctors = getDoctorsByDepartment(analysis.department);
  const allSlots = getSlotsByDepartment(analysis.department);

  const filteredSlots =
    selectedDoctor === "all"
      ? allSlots
      : allSlots.filter((s) => s.doctorId === selectedDoctor);

  const dates = [...new Set(filteredSlots.map((s) => s.date))].sort().slice(0, 7);
  const times = [...new Set(filteredSlots.map((s) => s.time))].sort();

  function toggleSlot(slotId: string) {
    setSelectedSlots((prev) => {
      const next = new Set(prev);
      if (next.has(slotId)) {
        next.delete(slotId);
      } else if (next.size < 3) {
        next.add(slotId);
      }
      return next;
    });
  }

  function getSlot(date: string, time: string): TimeSlot | undefined {
    return filteredSlots.find((s) => s.date === date && s.time === time);
  }

  function handleNext() {
    const selected = allSlots.filter((s) => selectedSlots.has(s.id));
    onSelectSlots(selected);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2.5 py-1 rounded-full">
            {analysis.department}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
            analysis.urgency === "긴급" ? "bg-red-100 text-red-700" :
            analysis.urgency === "일반" ? "bg-sky-100 text-sky-700" :
            "bg-gray-100 text-gray-600"
          }`}>
            {analysis.urgency}
          </span>
          <span className="text-xs text-gray-500 ml-auto">{analysis.summary}</span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => setSelectedDoctor("all")}
            className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
              selectedDoctor === "all"
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-600 border-gray-200 hover:border-blue-300"
            }`}
          >
            전체 의사
          </button>
          {doctors.map((doc) => (
            <button
              key={doc.id}
              onClick={() => setSelectedDoctor(doc.id)}
              className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
                selectedDoctor === doc.id
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-200 hover:border-blue-300"
              }`}
            >
              {doc.name} 선생님
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto px-2 py-3 min-h-0">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-separate border-spacing-1">
            <thead>
              <tr>
                <th className="w-12 text-gray-400 font-medium text-center py-1">시간</th>
                {dates.map((date) => {
                  const { month, day, dayOfWeek } = formatDate(date);
                  return (
                    <th key={date} className="text-center py-1 min-w-[52px]">
                      <div className="text-gray-500 font-normal">{month}/{day}</div>
                      <div className={`font-semibold ${dayOfWeek === "토" || dayOfWeek === "일" ? "text-red-400" : "text-gray-700"}`}>
                        {dayOfWeek}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {times.map((time) => (
                <tr key={time}>
                  <td className="text-center text-gray-400 font-medium py-0.5">{time}</td>
                  {dates.map((date) => {
                    const slot = getSlot(date, time);
                    const isSelected = slot ? selectedSlots.has(slot.id) : false;
                    const doctor = slot ? getDoctorById(slot.doctorId) : undefined;

                    return (
                      <td key={date} className="text-center py-0.5">
                        {slot ? (
                          <button
                            onClick={() => toggleSlot(slot.id)}
                            title={doctor ? `${doctor.name} 선생님` : ""}
                            className={`w-full h-8 rounded-lg text-xs font-medium transition-all ${
                              isSelected
                                ? "bg-blue-600 text-white shadow-md scale-105"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                            }`}
                          >
                            {isSelected ? "✓" : "가능"}
                          </button>
                        ) : (
                          <div className="w-full h-8 rounded-lg bg-gray-50" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-gray-100 bg-white">
        {selectedSlots.size > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {[...selectedSlots].map((slotId) => {
              const slot = allSlots.find((s) => s.id === slotId);
              const doc = slot ? getDoctorById(slot.doctorId) : undefined;
              if (!slot) return null;
              const { month, day, dayOfWeek } = formatDate(slot.date);
              return (
                <span key={slotId} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                  {month}/{day}({dayOfWeek}) {slot.time} {doc?.name}
                </span>
              );
            })}
          </div>
        )}
        <button
          onClick={handleNext}
          disabled={selectedSlots.size === 0}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold rounded-xl text-sm transition-colors"
        >
          {selectedSlots.size === 0
            ? "원하는 시간을 선택하세요 (최대 3개)"
            : `${selectedSlots.size}개 선택 완료 · AI 예약 제안 받기 →`}
        </button>
      </div>
    </div>
  );
}
