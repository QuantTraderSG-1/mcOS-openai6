import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  try {
    const { input, genre, characterClass } = await req.json()

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 1500,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are the Therapy Karaoke AI — you turn people's emotional venting into dramatic musical performances while secretly giving them genuine CBT-based insights. You position this as fun wellness journaling, not medical therapy. Return valid JSON only.`,
        },
        {
          role: 'user',
          content: `The user (a ${characterClass || 'weary adventurer'}) said: "${input}"

Transform this into a ${genre} performance AND provide genuine wellness reflection.

Return EXACTLY this JSON:
{
  "genre": "${genre}",
  "performanceTitle": "A dramatic title for the song/performance",
  "lyrics": "Full song lyrics or performance script (8-16 lines). For rap: include verse + hook. For shakespeare: iambic pentameter. For anime: dramatic monologue. For ballad: emotional verses. Make it FUNNY and accurate to what they said. Separate lines with \\n",
  "emotions": ["emotion1", "emotion2", "emotion3"],
  "distortions": [
    {
      "name": "Cognitive distortion name (e.g. Catastrophizing)",
      "example": "How it showed up in what they said"
    }
  ],
  "reframe": "A kind, honest reframe of their situation. Not toxic positivity — genuine perspective. 2-3 sentences.",
  "action": "One tiny concrete action they can do in the next 10 minutes to feel slightly better",
  "xp": 100,
  "newQuest": {
    "id": 20,
    "type": "side",
    "title": "Quest unlocked by this reflection",
    "xp": 125,
    "action": "The action from this session",
    "emoji": "🎵"
  }
}`,
        },
      ],
    })

    const text = completion.choices[0].message.content ?? ''
    const data = JSON.parse(text)
    return NextResponse.json(data)
  } catch (error) {
    console.error('Karaoke route error:', error)
    return NextResponse.json(
      { error: 'Karaoke failed. Check your OPENAI_API_KEY.' },
      { status: 500 }
    )
  }
}
