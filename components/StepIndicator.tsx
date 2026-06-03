"use client";

import { AppStep } from "@/lib/types";

const STEPS = [
  { key: "inquiry", label: "문의 접수", icon: "💬" },
  { key: "schedule", label: "일정 확인", icon: "📅" },
  { key: "suggestion", label: "예약 제안", icon: "✨" },
  { key: "confirmed", label: "예약 완료", icon: "✅" },
];

export default function StepIndicator({ currentStep }: { currentStep: AppStep }) {
  const currentIdx = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className="flex items-center justify-center gap-0 py-6">
      {STEPS.map((step, idx) => {
        const isDone = idx < currentIdx;
        const isActive = idx === currentIdx;

        return (
          <div key={step.key} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                  isDone
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-200"
                    : isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-200 scale-110"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {isDone ? "✓" : <span className="text-base">{step.icon}</span>}
              </div>
              <span
                className={`mt-1.5 text-xs font-medium whitespace-nowrap ${
                  isActive ? "text-blue-600" : isDone ? "text-emerald-600" : "text-gray-400"
                }`}
              >
                {step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={`h-0.5 w-12 sm:w-20 mx-1 mb-5 transition-all duration-500 ${
                  idx < currentIdx ? "bg-emerald-400" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
