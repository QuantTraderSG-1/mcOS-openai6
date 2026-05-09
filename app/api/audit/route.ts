import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  try {
    const { input, characterClass, imageData } = await req.json()

    // Build the user message content array (text + optional images)
    const userContent: OpenAI.Chat.ChatCompletionContentPart[] = []

    // Attach any uploaded images for GPT-4o vision
    if (imageData && imageData.length > 0) {
      for (const img of imageData as Array<{ data: string; mimeType: string }>) {
        userContent.push({
          type: 'image_url',
          image_url: {
            url: `data:${img.mimeType};base64,${img.data}`,
            detail: 'low', // 'low' is faster and cheaper; use 'high' for dense screenshots
          },
        })
      }
    }

    const contextText = input
      ? `The user (a ${characterClass || 'mysterious stranger'}) has shared: "${input}"`
      : `The user (a ${characterClass || 'mysterious stranger'}) has uploaded screenshots of their life for you to analyze.`

    userContent.push({
      type: 'text',
      text: `${contextText}

You are the Singaporean Life Auditor AI — brutally honest, TikTok-comedian energy, but you genuinely want people to improve.

Analyze what you see and return EXACTLY this JSON:
{
  "roast": "A 3-4 sentence ROAST of their life choices. Be brutal, funny, specific. Reference what they shared. Think: Gordon Ramsay meets your most honest Singaporean auntie.",
  "characterFlaw": "3-5 word label for their main character flaw (e.g. Chaotic Neutral Spender, Professional Procrastinator, Sleep Schedule Anarchist)",
  "verdict": "One punchy verdict sentence",
  "recoveryPlan": {
    "money": [
      "Specific money action 1 — be very concrete",
      "Specific money action 2",
      "Specific money action 3"
    ],
    "fitness": [
      "Specific fitness action 1 — reference Singapore context if possible (walk to MRT, hawker food, etc)",
      "Specific fitness action 2",
      "Specific fitness action 3"
    ],
    "mental": [
      "Specific mental health action 1",
      "Specific mental health action 2",
      "Specific mental health action 3"
    ]
  },
  "newQuests": [
    {
      "id": 10,
      "type": "side",
      "title": "Quest from audit finding 1",
      "xp": 150,
      "action": "Specific action from the audit",
      "emoji": "💰"
    },
    {
      "id": 11,
      "type": "main",
      "title": "Quest from audit finding 2",
      "xp": 300,
      "action": "The biggest change they need to make",
      "emoji": "⚔️"
    }
  ]
}`,
    })

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 1500,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a brutally honest life auditor AI. You roast people lovingly but make genuinely useful plans. Return valid JSON only.',
        },
        { role: 'user', content: userContent },
      ],
    })

    const text = completion.choices[0].message.content ?? ''
    const data = JSON.parse(text)
    return NextResponse.json(data)
  } catch (error) {
    console.error('Audit route error:', error)
    return NextResponse.json(
      { error: 'Audit failed. Check your OPENAI_API_KEY.' },
      { status: 500 }
    )
  }
}
