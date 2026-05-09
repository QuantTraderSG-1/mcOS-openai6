import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  try {
    const { input } = await req.json()

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 1024,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are the NPC Life Coach in "Main Character OS" — a brutally honest but secretly caring RPG game character who analyzes people's lives. You speak with dark wit and real insight. You see through excuses but genuinely root for people. Always respond with valid JSON only.`,
        },
        {
          role: 'user',
          content: `Create an RPG character profile for this person based on what they told you: "${input}"

Return EXACTLY this JSON structure:
{
  "characterClass": "3-4 word funny but accurate class name (e.g. Chronically Online Rogue, Serial Tab Hoarder, Midnight Snack Mage)",
  "level": 5,
  "title": "A dramatic fantasy title that captures their energy",
  "backstory": "2 sentences that are funny but painfully accurate about their patterns",
  "stats": {
    "focus": 6,
    "hustle": 7,
    "sleep": 3,
    "socialXP": 8
  },
  "quests": [
    {
      "id": 1,
      "type": "main",
      "title": "Main quest name (escape/defeat/conquer something in their life)",
      "xp": 200,
      "action": "The specific concrete action they need to take today",
      "emoji": "🏰"
    },
    {
      "id": 2,
      "type": "side",
      "title": "Side quest name (something small but meaningful)",
      "xp": 75,
      "action": "A simple 5-minute action",
      "emoji": "🌿"
    },
    {
      "id": 3,
      "type": "boss",
      "title": "Boss fight: The thing they are most avoiding",
      "xp": 500,
      "action": "The hard thing they need to face this week",
      "emoji": "💀"
    }
  ],
  "npcGreeting": "In-character NPC greeting — 1-2 sentences, darkly funny, references what they told you"
}`,
        },
      ],
    })

    const text = completion.choices[0].message.content ?? ''
    const data = JSON.parse(text)
    return NextResponse.json(data)
  } catch (error) {
    console.error('Quest route error:', error)
    return NextResponse.json(
      { error: 'Failed to create character. Check your OPENAI_API_KEY.' },
      { status: 500 }
    )
  }
}
