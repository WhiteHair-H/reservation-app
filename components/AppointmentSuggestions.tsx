"use client";

import { useState, useEffect } from "react";
import { TimeSlot, InquiryAnalysis, SuggestedAppointment } from "@/lib/types";
import { getDoctorById } from "@/lib/appointments";

const SUGGESTION_PROMPT = (analysis: InquiryAnalysis, slots: TimeSlot[]) => `
당신은 진료 예약 전문 AI입니다. 환자 정보와 선택 가능한 시간대를 바탕으로 최적의 예약 시간을 추천하세요.

환자 정보:
- 증상 요약: ${analysis.summary}
- 진료과: ${analysis.department}
- 긴급도: ${analysis.urgency}
- 키워드: ${analysis.keywords?.join(", ") || "없음"}

선택 가능한 시간대 (슬롯 ID 목록):
${slots.map((s, i) => `${i + 1}. ID: ${s.id} | 날짜: ${s.date} | 시간: ${s.time} | 의사ID: ${s.doctorId}`).join("\n")}

다음 JSON 형식으로 응답하세요:
{
  "suggestions": [
    {
      "slotId": "슬롯 ID",
      "reason": "이 시간을 추천하는 이유 (30자 이내)",
      "urgencyMatch": "높음|보통|낮음"
    }
  ],
  "overallComment": "전체적인 예약 안내 메시지 (60자 이내)"
}

긴급도가 높을수록 빠른 날짜를, 낮을수록 여유 있는 날짜를 우선 추천하세요.`;

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
}

interface Props {
  analysis: InquiryAnalysis;
  selectedSlots: TimeSlot[];
  onConfirm: (appointment: { slot: TimeSlot; doctorId: string; patientName: string }) => void;
}

export default function AppointmentSuggestions({ analysis, selectedSlots, onConfirm }: Props) {
  const [suggestions, setSuggestions] = useState<SuggestedAppointment[]>([]);
  const [overallComment, setOverallComment] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [chosen, setChosen] = useState<SuggestedAppointment | null>(null);
  const [patientName, setPatientName] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    generateSuggestions();
  }, []);

  async function generateSuggestions() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: SUGGESTION_PROMPT(analysis, selectedSlots) },
            { role: "user", content: "최적의 예약 시간을 추천해 주세요." },
          ],
          temperature: 0.2,
          max_tokens: 600,
        }),
      });

      if (!res.ok) throw new Error("API 오류");

      const data = await res.json();
      const raw = data.choices?.[0]?.message?.content || "";

      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch?.[0] || raw);

      const results: SuggestedAppointment[] = (parsed.suggestions || [])
        .slice(0, 3)
        .map((s: { slotId: string; reason: string; urgencyMatch: "높음" | "보통" | "낮음" }) => {
          const slot = selectedSlots.find((sl) => sl.id === s.slotId);
          const doctor = slot ? getDoctorById(slot.doctorId) : undefined;
          if (!slot || !doctor) return null;
          return { slot, doctor, reason: s.reason, urgencyMatch: s.urgencyMatch };
        })
        .filter(Boolean);

      setSuggestions(results.length > 0 ? results : buildFallback());
      setOverallComment(parsed.overallComment || "");
    } catch {
      setSuggestions(buildFallback());
    } finally {
      setIsLoading(false);
    }
  }

  function buildFallback(): SuggestedAppointment[] {
    return selectedSlots.slice(0, 3).map((slot, i) => {
      const doctor = getDoctorById(slot.doctorId)!;
      return {
        slot,
        doctor,
        reason: i === 0 ? "가장 빠른 예약 가능 시간입니다" : i === 1 ? "오전 진료로 대기 시간이 짧습니다" : "여유 있는 시간대입니다",
        urgencyMatch: (["높음", "보통", "낮음"] as const)[i],
      };
    });
  }

  function handleBook(suggestion: SuggestedAppointment) {
    setChosen(suggestion);
    setShowConfirmModal(true);
  }

  function handleConfirm() {
    if (!chosen || !patientName.trim()) return;
    onConfirm({ slot: chosen.slot, doctorId: chosen.doctor.id, patientName: patientName.trim() });
  }

  const urgencyColor = {
    높음: "text-red-600 bg-red-50 border-red-200",
    보통: "text-blue-600 bg-blue-50 border-blue-200",
    낮음: "text-gray-600 bg-gray-50 border-gray-200",
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-gray-800">AI 예약 추천</span>
          <span className="text-xs text-gray-400">· {analysis.department} · {analysis.urgency}</span>
        </div>
        {overallComment && (
          <p className="mt-1 text-sm text-gray-600">{overallComment}</p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <div className="w-12 h-12 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
            <p className="text-sm text-gray-500">AI가 최적의 예약 시간을 분석 중입니다...</p>
          </div>
        ) : (
          <>
            {suggestions.map((suggestion, idx) => (
              <div
                key={suggestion.slot.id}
                className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
                      {suggestion.doctor.imageInitial}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800 text-sm">{suggestion.doctor.name} 선생님</div>
                      <div className="text-xs text-gray-500">{suggestion.doctor.specialty}</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                    추천 {idx + 1}순위
                  </span>
                </div>

                <div className="bg-gray-50 rounded-xl p-3 mb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-sm font-semibold text-gray-700">{formatDate(suggestion.slot.date)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-semibold text-gray-700">{suggestion.slot.time}</span>
                    <span className={`ml-auto text-xs px-2 py-0.5 rounded-full border font-medium ${urgencyColor[suggestion.urgencyMatch]}`}>
                      적합도 {suggestion.urgencyMatch}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-500 mb-3 flex items-start gap-1">
                  <span className="text-blue-400 mt-0.5">💡</span>
                  {suggestion.reason}
                </p>

                <button
                  onClick={() => handleBook(suggestion)}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors"
                >
                  이 시간으로 예약하기
                </button>
              </div>
            ))}

            {suggestions.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <p>추천 가능한 시간이 없습니다.</p>
                <p className="text-sm mt-1">다른 시간대를 선택해 주세요.</p>
              </div>
            )}
          </>
        )}
      </div>

      {showConfirmModal && chosen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-5">
            <h3 className="text-base font-bold text-gray-800 mb-4">예약 확인</h3>
            <div className="space-y-2 mb-4 text-sm text-gray-700">
              <div className="flex justify-between">
                <span className="text-gray-500">진료과</span>
                <span className="font-medium">{analysis.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">담당의</span>
                <span className="font-medium">{chosen.doctor.name} 선생님</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">날짜</span>
                <span className="font-medium">{formatDate(chosen.slot.date)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">시간</span>
                <span className="font-medium">{chosen.slot.time}</span>
              </div>
            </div>
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 block mb-1">성함</label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="홍길동"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleConfirm}
                disabled={!patientName.trim()}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 text-white rounded-xl text-sm font-semibold transition-colors"
              >
                예약 완료
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
