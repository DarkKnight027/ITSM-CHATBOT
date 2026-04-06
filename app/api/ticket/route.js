import { NextResponse } from "next/server";

// In-memory store — works on Vercel serverless
const tickets = [];
let counter = 1000;

export async function POST(request) {
  const { title, description, priority, category, user_name, user_email } =
    await request.json();

  const newTicket = {
    ticket_id: `TKT-${counter + 1}`,
    title: title || "IT Support Request",
    description: description || "",
    priority: priority || "Medium",
    category: category || "General",
    user_name: user_name || "Anonymous",
    user_email: user_email || "not provided",
    status: "Open",
    created_at: new Date().toISOString(),
  };

  tickets.push(newTicket);
  counter++;

  return NextResponse.json({
    success: true,
    ticket: newTicket,
    message: `Ticket ${newTicket.ticket_id} created successfully.`,
  });
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const ticket_id = searchParams.get("ticket_id");

  const ticket = tickets.find((t) => t.ticket_id === ticket_id);

  if (!ticket) {
    return NextResponse.json({
      success: false,
      message: `No ticket found with ID ${ticket_id}`,
    });
  }

  return NextResponse.json({ success: true, ticket });
}