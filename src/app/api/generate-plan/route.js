import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { PDFParse } from "pdf-parse";

import path from "path";
import { pathToFileURL } from "url";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Fix for Next.js server environment: Use a local path for the worker (formatted for Windows/ESM)
const workerPath = path.join(process.cwd(), "node_modules/pdfjs-dist/build/pdf.worker.mjs");
PDFParse.setWorker(pathToFileURL(workerPath).href);

export async function POST(request) {
  try {
    const formData = await request.formData();
    const role = formData.get("role");
    const experienceLevel = formData.get("experienceLevel");
    let resume = formData.get("resume") || "";
    const file = formData.get("file");

    if (file) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (file.name.toLowerCase().endsWith('.pdf')) {
        const parser = new PDFParse({ data: buffer });
        const result = await parser.getText();
        resume = result.text;
        await parser.destroy();
      } else {
        resume = buffer.toString('utf-8');
      }
    }

    if (!resume || !resume.trim() || !role) {
      return NextResponse.json(
        { error: "Resume (or CV file) and Target Role are required" },
        { status: 400 }
      );
    }

    if (!process.env.SERPAPI_API_KEY || !process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "API keys are missing in .env.local" },
        { status: 500 }
      );
    }

    // 1. Fetch live job requirements from SerpApi
    const serpApiUrl = new URL("https://serpapi.com/search.json");
    serpApiUrl.searchParams.append("engine", "google_jobs");
    serpApiUrl.searchParams.append("q", `${role} jobs`);
    serpApiUrl.searchParams.append("hl", "en");
    serpApiUrl.searchParams.append("location", "United States");
    serpApiUrl.searchParams.append("api_key", process.env.SERPAPI_API_KEY);

    const serpResponse = await fetch(serpApiUrl);
    const serpData = await serpResponse.json();

    if (!serpData.jobs_results || serpData.jobs_results.length === 0) {
      return NextResponse.json(
        { error: "No job listings found for this role at the moment." },
        { status: 404 }
      );
    }

    // Extract relevant skills and requirements from top 5 job descriptions
    const jobDescriptions = serpData.jobs_results
      .slice(0, 5)
      .map((job) => `Title: ${job.title}\nDescription: ${job.description}`)
      .join("\n\n---\n\n");

    // 2. Call Gemini API to analyze gap and generate plan
    const prompt = `
      You are an expert career coach and tech mentor. Your task is to analyze a candidate's resume and compare it against current, real-world job requirements to generate a personalized, 4-week study plan.
      
      TARGET ROLE: ${role}
      EXPERIENCE LEVEL: ${experienceLevel}
      
      CANDIDATE RESUME / SKILLS:
      ${resume}
      
      CURRENT JOB MARKET REQUIREMENTS (From Live Job Postings):
      ${jobDescriptions}
      
      INSTRUCTIONS:
      1. Analyze the gap between the candidate's resume/skills and the current job market requirements, specifically taking their Experience Level (${experienceLevel}) into account. Extract their technical and behavioral skills.
      2. Create a 4-week study plan to bridge these gaps tailored specifically for a ${experienceLevel} professional.
      3. For each week, provide:
         - A "focus" area.
         - A "description" explaining why this is important based on the gap.
         - A list of "topics" to cover.
         - A list of "resources" with "title" and "url". CRITICAL: Include a mix of official documentation AND at least one YouTube video tutorial link per week (essential for beginners).
      
      OUTPUT FORMAT:
      You must respond with ONLY valid JSON data in the following array format, with no markdown codeblocks or extra text:
      [
        {
          "week": 1,
          "focus": "String",
          "description": "String",
          "topics": ["String", "String"],
          "resources": [
            { "title": "String", "url": "String" }
          ]
        }
      ]
    `;

    const modelResponse = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    let planJson;
    try {
      let text = typeof modelResponse.text === 'function' ? modelResponse.text() : modelResponse.text;
      // Remove markdown codeblock backticks if present
      if (text.startsWith("```json")) {
        text = text.substring(7);
      } else if (text.startsWith("```")) {
        text = text.substring(3);
      }
      if (text.endsWith("```")) {
        text = text.substring(0, text.length - 3);
      }
      planJson = JSON.parse(text.trim());
    } catch (parseError) {
      console.error("Error parsing Gemini response:", parseError);
      return NextResponse.json(
        { error: "Failed to parse the AI generated study plan: " + parseError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ plan: planJson }, { status: 200 });

  } catch (error) {
    console.error("Generate Plan Error:", error);
    return NextResponse.json(
      { error: `An error occurred: ${error.message}` },
      { status: 500 }
    );
  }
}
