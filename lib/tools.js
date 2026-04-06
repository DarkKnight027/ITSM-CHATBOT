const tools = [
  {
    type: "function",
    function: {
      name: "search_kb",
      description:
        "Search the IT knowledge base for troubleshooting steps based on the user's problem. Use this when the user describes a technical issue.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "The user's problem description, e.g. 'cannot connect to wifi' or 'outlook not working'",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_ticket",
      description:
        "Create an ITSM support ticket when troubleshooting steps are exhausted and the issue is still unresolved, or when the user explicitly asks to raise a ticket.",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Short title summarizing the issue",
          },
          description: {
            type: "string",
            description:
              "Full description of the issue including what the user tried",
          },
          priority: {
            type: "string",
            enum: ["Low", "Medium", "High", "Critical"],
            description:
              "Priority based on business impact. Critical = cannot work. High = major disruption. Medium = workaround exists. Low = minor.",
          },
          category: {
            type: "string",
            enum: ["Network", "Account", "Hardware", "Software", "Email", "Printer", "General"],
            description: "Category of the IT issue",
          },
          user_name: {
            type: "string",
            description: "Name of the user raising the ticket",
          },
          user_email: {
            type: "string",
            description: "Email of the user raising the ticket",
          },
        },
        required: ["title", "description", "priority", "category"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_ticket_status",
      description:
        "Check the status of an existing support ticket using the ticket ID.",
      parameters: {
        type: "object",
        properties: {
          ticket_id: {
            type: "string",
            description: "The ticket ID, e.g. 'TKT-1001'",
          },
        },
        required: ["ticket_id"],
      },
    },
  },
];

module.exports = { tools };
