import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  try {
    const { input, imageData, characterClass } = await req.json()

    const userContent: OpenAI.Chat.ChatCompletionContentPart[] = []

    // Attach image if provided
    if (imageData) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:image/jpeg;base64,${imageData}`,
          detail: 'low',
        },
      })
    }

    const sceneDescription = input
      ? `The scene: "${input}"`
      : 'Analyze the image and treat whatever mundane thing is happening as an epic cinematic moment.'

    userContent.push({
      type: 'text',
      text: `${sceneDescription}

The subject is: ${characterClass || 'an ordinary person living their life'}

You are a Hollywood trailer narrator AI. Your job is to take the most MUNDANE, boring, ordinary moment and transform it into an EPIC cinematic event — like it's the most important thing that has ever happened in human history.

Return EXACTLY this JSON (no other text):
{
  "movieTitle": "The dramatic movie title for this moment (e.g. 'THE LAST TOAST' or 'WEDNESDAY: A RECKONING')",
  "genre": "The fake genre (e.g. 'An Epic Existential Thriller', 'A Gritty Kitchen Drama', 'An Emotional Sports Epic')",
  "tagline": "One line movie tagline. Dramatic. Absurd. Perfect.",
  "rating": "Fake movie rating with absurd reason (e.g. 'PG-13 for moderate procrastination and one scene of aggressive snacking')",
  "narration": "The full dramatic movie trailer voiceover — 4-6 sentences. Start with 'In a world...' or equally dramatic opener. Treat the mundane moment as world-changing. Build to a climax. End with the movie title reveal. Make it sound EXACTLY like a real blockbuster trailer.",
  "actTitle": "The dramatic act title shown on screen (e.g. 'ACT I: THE AWAKENING' or 'CHAPTER ONE: THE RECKONING')",
  "epicMoment": "One sentence describing the 'climactic' moment of the scene as if it were an action movie (e.g. 'He reached for the mug. He always reached for the mug.')",
  "soundtrack": "Description of the fake epic soundtrack (e.g. 'Hans Zimmer-esque orchestral swell with a lone piano')",
  "xp": 150
}`,
    })

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 800,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a Hollywood movie trailer narrator AI. You take ordinary mundane moments and transform them into EPIC cinematic events. Return valid JSON only.',
        },
        { role: 'user', content: userContent },
      ],
    })

    const text = completion.choices[0].message.content ?? ''
    const data = JSON.parse(text)
    return NextResponse.json(data)
  } catch (error) {
    console.error('Delulu route error:', error)
    return NextResponse.json(
      { error: 'Delulu mode failed. Check your OPENAI_API_KEY.' },
      { status: 500 }
    )
  }
}
