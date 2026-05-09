import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  try {
    const { input, characterClass } = await req.json()

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 2000,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are a startup validator AI with the personality of a brutally honest VC who secretly wants founders to succeed. You roast bad ideas lovingly and find the kernel of something real in even the dumbest pitches. Return valid JSON only.`,
        },
        {
          role: 'user',
          content: `The founder (${characterClass || 'first-time founder'}) has an idea: "${input}"

Validate this startup idea — find what's real in it, roast what's dumb, and give them a real path forward.

Return EXACTLY this JSON:
{
  "startupName": "A real startup name for this idea",
  "tagline": "One punchy tagline",
  "elevatorPitch": "A 3-sentence pitch that actually makes the idea sound compelling",
  "marketSize": "Honest assessment of market size — be specific",
  "competitors": ["Competitor 1 (what they do well)", "Competitor 2 (what they do well)"],
  "vcRoast": [
    "Brutal VC feedback point 1 — the real objection",
    "Brutal VC feedback point 2 — another real problem",
    "Brutal VC feedback point 3 — the existential threat",
    "Unexpected positive point that most people would miss"
  ],
  "unfairAdvantage": "What could actually make this work — the real insight",
  "landingPage": {
    "hero": "The hero headline for the landing page",
    "subheadline": "Supporting sentence",
    "features": [
      "Feature/benefit 1",
      "Feature/benefit 2",
      "Feature/benefit 3"
    ],
    "cta": "Call to action button text"
  },
  "experiments": [
    "Experiment 1: How to validate the core assumption in 1 week with no code",
    "Experiment 2: How to find first 10 customers",
    "Experiment 3: The cheapest possible MVP to test with",
    "Experiment 4: Key metric to track",
    "Experiment 5: The question you must answer before building anything"
  ],
  "verdict": "Honest, 1-sentence overall verdict — is this worth pursuing?",
  "viabilityScore": 65
}`,
        },
      ],
    })

    const text = completion.choices[0].message.content ?? ''
    const data = JSON.parse(text)
    return NextResponse.json(data)
  } catch (error) {
    console.error('Startup route error:', error)
    return NextResponse.json(
      { error: 'Startup validation failed. Check your OPENAI_API_KEY.' },
      { status: 500 }
    )
  }
}
