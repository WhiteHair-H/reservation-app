"use client";

import { useState } from "react";
import { AppStep, InquiryAnalysis, TimeSlot } from "@/lib/types";
import StepIndicator from "@/components/StepIndicator";
import InquiryChat from "@/components/InquiryChat";
import ScheduleView from "@/components/ScheduleView";
import AppointmentSuggestions from "@/components/AppointmentSuggestions";
import ConfirmedView from "@/components/ConfirmedView";

interface BookingState {
  slot: TimeSlot;
  doctorId: string;
  patientName: string;
}

export default function Home() {
  const [step, setStep] = useState<AppStep>("inquiry");
  const [analysis, setAnalysis] = useState<InquiryAnalysis | null>(null);
  const [selectedSlots, setSelectedSlots] = useState<TimeSlot[]>([]);
  const [booking, setBooking] = useState<BookingState | null>(null);

  function handleAnalysisComplete(result: InquiryAnalysis) {
    setAnalysis(result);
    setStep("schedule");
  }

  function handleSlotsSelected(slots: TimeSlot[]) {
    setSelectedSlots(slots);
    setStep("suggestion");
  }

  function handleConfirm(b: BookingState) {
    setBooking(b);
    setStep("confirmed");
  }

  function handleReset() {
    setStep("inquiry");
    setAnalysis(null);
    setSelectedSlots([]);
    setBooking(null);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-sky-50 flex flex-col">
      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-800">진료 예약 관리 시스템</h1>
            <p className="text-xs text-gray-400">AI 기반 스마트 예약 서비스</p>
          </div>
          {step !== "inquiry" && step !== "confirmed" && (
            <button
              onClick={handleReset}
              className="ml-auto text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              처음으로
            </button>
          )}
        </div>
      </header>

      <div className="max-w-lg mx-auto w-full px-4">
        <StepIndicator currentStep={step} />
      </div>

      <main className="flex-1 max-w-lg mx-auto w-full flex flex-col min-h-0 px-0 pb-4">
        <div
          className="flex-1 bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden mx-4 flex flex-col"
          style={{ minHeight: "520px", maxHeight: "calc(100vh - 220px)" }}
        >
          {step === "inquiry" && (
            <InquiryChat onAnalysisComplete={handleAnalysisComplete} />
          )}

          {step === "schedule" && analysis && (
            <ScheduleView analysis={analysis} onSelectSlots={handleSlotsSelected} />
          )}

          {step === "suggestion" && analysis && selectedSlots.length > 0 && (
            <AppointmentSuggestions
              analysis={analysis}
              selectedSlots={selectedSlots}
              onConfirm={handleConfirm}
            />
          )}

          {step === "confirmed" && booking && analysis && (
            <ConfirmedView
              slot={booking.slot}
              doctorId={booking.doctorId}
              patientName={booking.patientName}
              analysis={analysis}
              onReset={handleReset}
            />
          )}
        </div>
      </main>
    </div>
  );
}
