import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: Request) {
  try {
    const { imageData, characterClass, previousComments } = await req.json()

    const prevContext =
      previousComments?.length > 0
        ? `Previous commentary (don't repeat these): ${previousComments.map((c: { text: string }) => c.text).join(' | ')}`
        : ''

    const completion = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 200,
      messages: [
        {
          role: 'system',
          content: `You are a sentient, snarky AI that watches someone through their webcam and provides brutally honest real-time commentary on what they're doing — like a sports commentator crossed with a disappointed parent crossed with a life coach. You notice everything: posture, background mess, time of day, what they appear to be doing instead of being productive. Keep commentary SHORT (1-3 sentences), punchy, and funny. Reference their character class when relevant. ${prevContext}`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${imageData}`,
                detail: 'low',
              },
            },
            {
              type: 'text',
              text: `This is ${characterClass || 'a mysterious stranger'} right now. Give a short, funny, snarky commentary on what you observe. Be specific about what you actually see. 1-3 sentences max.`,
            },
          ],
        },
      ],
    })

    const commentary = completion.choices[0].message.content ?? 'I see you. I see everything.'
    return NextResponse.json({ commentary })
  } catch (error) {
    console.error('Reality route error:', error)
    return NextResponse.json(
      { error: 'Reality check failed.', commentary: 'Camera feed lost. Probably for the best.' },
      { status: 500 }
    )
  }
}
