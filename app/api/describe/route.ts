import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  try {
    const { imageData } = await req.json()

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 1024,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are a wildly perceptive NPC Life Coach who can read a person's entire life story from a single photo. You notice everything — clothing, posture, environment, expression, what's in the background, time of day, accessories, energy. You make confident (and funny) inferences about who this person is. Return valid JSON only.`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${imageData}`, detail: 'high' },
            },
            {
              type: 'text',
              text: `Look at this photo and infer who this person is — their vibe, job, habits, what they probably stress about, what they're avoiding. Be specific about what you actually see. Be funny but not mean.

Return EXACTLY this JSON:
{
  "characterClass": "3-4 word class name based on what you see (e.g. 'Hoodie-Clad Night Owl', 'Laptop-Bag Corporate Escapee', 'Plant-Mom Overachiever')",
  "level": 5,
  "title": "Dramatic title based on their vibe",
  "backstory": "2 funny but accurate sentences about who this person probably is, based specifically on what you see in the photo",
  "stats": { "focus": 6, "hustle": 7, "sleep": 3, "socialXP": 8 },
  "visualObservations": "2-3 sentences describing what you actually see: their outfit, environment, expression, background details — the evidence for your conclusions",
  "quests": [
    { "id": 1, "type": "main", "title": "Main quest based on their vibe", "xp": 200, "action": "Specific action for this type of person", "emoji": "🏰" },
    { "id": 2, "type": "side", "title": "Side quest", "xp": 75, "action": "5-minute action", "emoji": "🌿" },
    { "id": 3, "type": "boss", "title": "Boss fight: the thing someone like them avoids", "xp": 500, "action": "The confrontation they need", "emoji": "💀" }
  ],
  "npcGreeting": "In-character NPC greeting referencing specific things you saw in the photo — 1-2 sentences, darkly funny"
}`,
            },
          ],
        },
      ],
    })

    const text = completion.choices[0].message.content ?? ''
    const data = JSON.parse(text)
    return NextResponse.json(data)
  } catch (error) {
    console.error('Describe route error:', error)
    return NextResponse.json({ error: 'Failed to analyze photo.' }, { status: 500 })
  }
}
