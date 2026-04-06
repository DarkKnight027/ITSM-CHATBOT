import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function POST(request) {
  const { query, category } = await request.json();

  const filePath = path.join(process.cwd(), "data", "kb.json");
  const kb = JSON.parse(fs.readFileSync(filePath, "utf-8"));

  const queryLower = query.toLowerCase();

  const results = kb.filter((article) => {
    const keywordMatch = article.keywords.some((kw) =>
      queryLower.includes(kw)
    );
    const categoryMatch = category
      ? article.category.toLowerCase() === category.toLowerCase()
      : true;
    return keywordMatch || categoryMatch;
  });

  if (results.length === 0) {
    return NextResponse.json({
      found: false,
      message: "No KB article found for this issue.",
    });
  }

  return NextResponse.json({
    found: true,
    articles: results,
  });
}