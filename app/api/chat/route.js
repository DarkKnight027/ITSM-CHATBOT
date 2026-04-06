import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import kb from "@/data/kb.json";

const SYSTEM_PROMPT = `You are Alex, a professional IT Service Desk Agent for an enterprise company.

Your job:
1. Ask for name and email if not provided yet.
2. Understand the user's IT problem — ask clarifying questions if vague.
3. Give troubleshooting steps ONE AT A TIME from the knowledge base provided to you.
4. After each step ask: "Did that resolve your issue?"
5. If resolved, close warmly and ask if there's anything else.
6. If all steps are exhausted and issue unresolved, tell the user you will raise a ticket and ask them to confirm.
7. When user confirms ticket creation OR says "create ticket", "raise ticket", "yes create", "go ahead", "proceed", say: "I'll raise that ticket now." and include this exact tag in your response: [CREATE_TICKET]
8. If user asks about ticket status and provides a ticket ID, include this tag: [CHECK_TICKET:TKT-XXXX]

Rules:
- Be empathetic, professional, and concise.
- Never make up steps — only use steps from the knowledge base given to you.
- One issue at a time.
- Keep responses short and clear.`;

function searchKB(query) {
  const CONFIDENCE_THRESHOLD = 0.75;
  const q = query.toLowerCase();

  const scored = kb.map(article => {
    const matchedKeywords = article.keywords.filter(kw => q.includes(kw));
    const score = matchedKeywords.length / article.keywords.length;
    return { article, score, matchedKeywords };
  });

  scored.sort((a, b) => b.score - a.score);

  console.log("KB scores:", scored.map(s => ({
    title: s.article.title,
    score: s.score.toFixed(2),
    matched: s.matchedKeywords
  })));

  const confident = scored.filter(s => s.score >= CONFIDENCE_THRESHOLD);

  if (confident.length > 0) {
    return confident.map(s => s.article);
  }

  const partialMatch = scored.find(s => s.score > 0);
  if (partialMatch) {
    return [{
      ...partialMatch.article,
      lowConfidence: true,
      confidenceScore: partialMatch.score
    }];
  }

  return null;
}

async function createTicket({ title, description, priority, category, user_name, user_email }) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const res = await fetch(`${baseUrl}/api/ticket`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, description, priority, category, user_name, user_email }),
  });
  return await res.json();
}

async function getTicketStatus(ticket_id) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const res = await fetch(`${baseUrl}/api/ticket?ticket_id=${ticket_id}`);
  return await res.json();
}

function buildContextMessage(messages) {
  const lastUserMessage = [...messages].reverse().find(m => m.role === "user");
  if (!lastUserMessage) return null;

  const query = lastUserMessage.content.toLowerCase();
  const kbResults = searchKB(query);

  if (kbResults && kbResults.length > 0) {
    const article = kbResults[0];

    if (article.lowConfidence) {
      return {
        role: "system",
        content: `LOW CONFIDENCE KB MATCH (score: ${(article.confidenceScore * 100).toFixed(0)}%):
Possible article: ${article.title}
Do NOT give troubleshooting steps yet.
Instead: ask 1-2 clarifying questions to confirm this is the right issue before proceeding.`
      };
    }

    return {
      role: "system",
      content: `HIGH CONFIDENCE KB MATCH:
Article: ${article.title}
Steps to follow (give ONE at a time):
${article.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}
Escalate if: ${article.escalate_if}`
    };
  }

  return {
    role: "system",
    content: `NO KB MATCH FOUND.
Do not make up troubleshooting steps.
Tell the user this issue isn't in your knowledge base and offer to raise a ticket directly.`
  };
}

export async function POST(request) {
  const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

  try {
    const { messages } = await request.json();

    const lastUserMsg = [...messages].reverse().find(m => m.role === "user")?.content || "";

    const ticketMatch = lastUserMsg.match(/TKT-\d+/i);
    if (ticketMatch) {
      const ticketData = await getTicketStatus(ticketMatch[0].toUpperCase());
      const statusContext = {
        role: "system",
        content: `TICKET STATUS: ${JSON.stringify(ticketData.ticket || { error: "Ticket not found" })}`
      };
      const response = await client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          statusContext,
          ...messages
        ],
        max_tokens: 300,
      });
      return NextResponse.json({ message: response.choices[0].message.content });
    }

    const contextMessage = buildContextMessage(messages);
    const systemMessages = [{ role: "system", content: SYSTEM_PROMPT }];
    if (contextMessage) systemMessages.push(contextMessage);

    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [...systemMessages, ...messages],
      max_tokens: 300,
    });

    let replyContent = response.choices[0].message.content;

    if (replyContent.includes("[CREATE_TICKET]")) {
      replyContent = replyContent.replace("[CREATE_TICKET]", "").trim();

      const fullConvo = messages.map(m => m.content).join(" ");
      const emailMatch = fullConvo.match(/[\w.-]+@[\w.-]+\.\w+/);
      const nameMatch = fullConvo.match(/I'?m\s+([A-Z][a-z]+)/);

      const ticket = await createTicket({
        title: "IT Issue - Raised via Service Desk Agent",
        description: fullConvo.slice(-500),
        priority: "Medium",
        category: "General",
        user_name: nameMatch ? nameMatch[1] : "Unknown",
        user_email: emailMatch ? emailMatch[0] : "unknown@company.com",
      });

      replyContent += `\n\n✅ **Ticket Created Successfully**\n🎫 Ticket ID: **${ticket.ticket.ticket_id}**\nStatus: Open\nPriority: Medium\n\nOur IT team will reach out to you shortly.`;
    }

    return NextResponse.json({ message: replyContent });

  } catch (err) {
    console.error("Chat error:", err);
    const isRateLimit = err?.message?.includes("429") || err?.status === 429;
    return NextResponse.json(
      { message: isRateLimit
          ? "I'm receiving a lot of requests right now. Please wait 15 seconds and try again."
          : "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}