"use client";

import { useState, useRef, useEffect } from "react";
import { Message, InquiryAnalysis, Department } from "@/lib/types";
import { DEPARTMENT_KEYWORDS, DEPARTMENTS } from "@/lib/appointments";

const SYSTEM_PROMPT = `당신은 병원 진료 예약을 도와주는 AI 어시스턴트입니다. 친절하고 전문적으로 환자의 증상을 파악하여 적절한 진료과를 안내합니다.

환자의 메시지를 분석하여 아래 JSON 형식으로만 응답하세요.
절대로 마크다운(백틱, \`\`\`json 등)을 사용하지 마세요. 순수 JSON 텍스트만 출력하세요.

{"message":"환자에게 전달할 친절한 한국어 메시지","analysis":{"department":"내과","urgency":"일반","keywords":["증상"],"summary":"증상 요약 20자 이내","needsMoreInfo":false}}

department는 반드시 다음 중 하나: 내과 / 외과 / 정형외과 / 피부과 / 이비인후과 / 안과 / 신경과 / 소화기내과
urgency는 반드시 다음 중 하나: 긴급 / 일반 / 정기
needsMoreInfo가 true이면 followUpQuestion 필드를 추가하세요.
증상이 명확하면 needsMoreInfo: false로 즉시 진료과를 추천하세요.
긴급 증상(흉통, 의식불명, 심한 출혈 등)은 urgency를 긴급으로 설정하세요.
JSON 외 다른 텍스트는 절대 출력하지 마세요.`;

interface Props {
  onAnalysisComplete: (analysis: InquiryAnalysis) => void;
}

export default function InquiryChat({ onAnalysisComplete }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "안녕하세요! 진료 예약 AI 어시스턴트입니다.\n\n어디가 불편하신지 편하게 말씀해 주세요. 증상을 파악하여 적절한 진료과와 예약 가능한 시간을 안내해 드리겠습니다.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [analysis, setAnalysis] = useState<InquiryAnalysis | null>(null);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function detectDepartmentLocally(text: string): Department {
    const lower = text.toLowerCase();
    let best: Department = "내과";
    let maxScore = 0;
    for (const [dept, keywords] of Object.entries(DEPARTMENT_KEYWORDS)) {
      const score = keywords.filter((k) => lower.includes(k)).length;
      if (score > maxScore) {
        maxScore = score;
        best = dept as Department;
      }
    }
    return best;
  }

  async function sendMessage() {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    const conversationHistory = [...messages, userMsg]
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...conversationHistory,
          ],
          temperature: 0.3,
          max_tokens: 2000,
        }),
      });

      let data: Record<string, unknown>;
      try {
        data = await res.json();
      } catch {
        throw new Error(`서버 응답 파싱 실패 (status=${res.status})`);
      }

      if (!res.ok) {
        const errMsg = (data?.error as string) || "알 수 없는 오류";
        console.error(`[OpenRouter 오류] status=${res.status}`, errMsg);
        if (res.status === 401) setApiKeyMissing(true);
        throw new Error(`${res.status}: ${errMsg}`);
      }

      const choices = data.choices as Array<{ message: { content: string } }> | undefined;
      const raw = choices?.[0]?.message?.content || "";
      console.log("[OpenRouter 응답]", raw.slice(0, 200));

      let parsed: { message: string; analysis: InquiryAnalysis };
      try {
        // 마크다운 코드블록 제거 후 JSON 추출
        const stripped = raw.replace(/```(?:json)?\s*/gi, "").replace(/```/g, "").trim();
        const jsonMatch = stripped.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch?.[0] ?? stripped);
      } catch {
        parsed = {
          message: raw || "죄송합니다. 다시 한번 말씀해 주시겠어요?",
          analysis: {
            department: detectDepartmentLocally(input),
            urgency: "일반",
            keywords: [],
            summary: input.slice(0, 20),
            needsMoreInfo: true,
          },
        };
      }

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: parsed.message,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (parsed.analysis && !parsed.analysis.needsMoreInfo) {
        setAnalysis(parsed.analysis);
      }
    } catch (err) {
      const errDetail = err instanceof Error ? err.message : String(err);
      console.error("[InquiryChat 오류]", errDetail);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: apiKeyMissing
            ? "API 키가 유효하지 않습니다. .env.local 파일의 OPENROUTER_API_KEY를 확인해 주세요."
            : `오류가 발생했습니다: ${errDetail}\n\n브라우저 개발자 도구(F12) 콘솔에서 자세한 내용을 확인하세요.`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function useDemoMode(dept: Department) {
    const demoAnalysis: InquiryAnalysis = {
      department: dept,
      urgency: "일반",
      keywords: [dept],
      summary: `${dept} 진료 희망`,
      needsMoreInfo: false,
    };
    setAnalysis(demoAnalysis);
    const msg: Message = {
      id: Date.now().toString(),
      role: "assistant",
      content: `${dept}으로 진료과를 선택했습니다. 예약 가능한 일정을 확인해 드리겠습니다.`,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, msg]);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-0.5">
                AI
              </div>
            )}
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-blue-600 text-white rounded-tr-sm"
                  : "bg-white text-gray-800 border border-gray-100 shadow-sm rounded-tl-sm"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0">
              AI
            </div>
            <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1 items-center">
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {analysis && (
        <div className="mx-4 mb-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-emerald-600 font-semibold text-sm">분석 완료</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              analysis.urgency === "긴급" ? "bg-red-100 text-red-700" :
              analysis.urgency === "일반" ? "bg-blue-100 text-blue-700" :
              "bg-gray-100 text-gray-600"
            }`}>
              {analysis.urgency}
            </span>
          </div>
          <p className="text-sm text-gray-700">
            <strong>{analysis.department}</strong> 진료를 추천드립니다
          </p>
          <button
            onClick={() => onAnalysisComplete(analysis)}
            className="mt-2 w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold py-2 rounded-lg transition-colors"
          >
            일정 확인하기 →
          </button>
        </div>
      )}

      {apiKeyMissing && (
        <div className="mx-4 mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <p className="text-xs text-amber-800 font-medium mb-2">데모 모드 — 진료과를 직접 선택하세요</p>
          <div className="flex flex-wrap gap-1.5">
            {DEPARTMENTS.map((d) => (
              <button
                key={d}
                onClick={() => useDemoMode(d)}
                className="text-xs px-2.5 py-1 bg-white border border-amber-300 rounded-full text-amber-800 hover:bg-amber-100 transition-colors"
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 border-t border-gray-100 bg-white">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="증상을 입력하세요... (예: 허리가 아파요, 두통이 있어요)"
            rows={2}
            className="flex-1 resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-transparent"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="flex-shrink-0 w-10 h-10 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 text-white rounded-xl flex items-center justify-center transition-colors"
          >
            <svg className="w-5 h-5 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1.5 text-center">Enter로 전송 · Shift+Enter로 줄바꿈</p>
      </div>
    </div>
  );
}
