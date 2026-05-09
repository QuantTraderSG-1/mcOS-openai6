import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

function trumpify(text: string): string {
  return client.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 300,
    messages: [
      {
        role: 'system',
        content: `Rewrite in the style of a hyper, energetic, bombastic American TV personality who is always at 110%.
Rules:
- SHORT sentences. Machine-gun delivery.
- Lots of exclamation points. Never periods if you can help it.
- Repeat for emphasis: "Huge! Massive! The biggest!"
- Random CAPS on key words for stress: "This is TREMENDOUS"
- Add "Wow.", "Unbelievable.", "Nobody does this better!" between thoughts
- Tangents are welcome: go off, then snap back louder
- End on a high-energy kicker line
- Same facts, just turned up to maximum volume`,
      },
      { role: 'user', content: text },
    ],
  }).then(r => r.choices[0].message.content ?? text)
}

export async function POST(req: Request) {
  try {
    const { text } = await req.json()

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ useBrowserTTS: true })
    }

    // Rewrite in the style first, then speak it
    const styledText = await trumpify(text)

    const mp3 = await client.audio.speech.create({
      model: 'tts-1',
      voice: 'onyx',       // deep authoritative voice
      input: styledText.slice(0, 500),
      speed: 0.92,         // slightly slower = more deliberate
    })

    const arrayBuffer = await mp3.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    return NextResponse.json({ audioBase64: base64, styledText })
  } catch (error) {
    console.error('Speak route error:', error)
    return NextResponse.json({ useBrowserTTS: true })
  }
}