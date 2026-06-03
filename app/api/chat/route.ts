import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "OPENROUTER_API_KEY not configured" }, { status: 500 });
  }

  const body = await req.json();

  let response: Response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
        "X-Title": "Medical Appointment System",
      },
      body: JSON.stringify({
        model: "google/gemini-3.5-flash",
        ...body,
      }),
    });
  } catch (e) {
    return NextResponse.json({ error: `네트워크 오류: ${e}` }, { status: 502 });
  }

  const text = await response.text();

  if (!response.ok) {
    return NextResponse.json(
      { error: text || `HTTP ${response.status}` },
      { status: response.status }
    );
  }

  try {
    const data = JSON.parse(text);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: `OpenRouter 응답 파싱 실패: ${text.slice(0, 300)}` },
      { status: 502 }
    );
  }
}
