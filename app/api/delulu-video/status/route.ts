import { fal } from '@fal-ai/client'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const requestId = searchParams.get('requestId')
  const modelId   = searchParams.get('modelId')

  if (!requestId || !modelId) {
    return NextResponse.json({ error: 'Missing requestId or modelId' }, { status: 400 })
  }

  const falKey = process.env.FAL_KEY
  if (!falKey) {
    return NextResponse.json({ status: 'FAILED', error: 'FAL_KEY not set' })
  }

  try {
    fal.config({ credentials: falKey })

    const status = await fal.queue.status(modelId, { requestId, logs: false })
    console.log(`Poll [${modelId}] → ${status.status}`)

    if (status.status === 'COMPLETED') {
      const result = await fal.queue.result(modelId, { requestId })

      // Different fal.ai models return video URL in different shapes:
      // Kling:    result.data.video.url
      // WAN:      result.data.video.url
      // Minimax:  result.data.video.url or result.data.videos[0].url
      // Hunyuan:  result.data.video.url
      const data = result.data as Record<string, unknown>

      const videoUrl =
        (data?.video as { url?: string })?.url ||
        (Array.isArray(data?.videos) ? (data.videos as Array<{ url: string }>)[0]?.url : null) ||
        (data?.video_url as string) ||
        null

      if (!videoUrl) {
        console.error('No video URL found in result:', JSON.stringify(data).slice(0, 300))
        return NextResponse.json({ status: 'FAILED', error: 'No video URL in result' })
      }

      return NextResponse.json({ status: 'COMPLETED', videoUrl })
    }

    if (status.status === 'FAILED') {
      return NextResponse.json({ status: 'FAILED', error: 'fal.ai job failed' })
    }

    // IN_QUEUE or IN_PROGRESS — keep polling
    return NextResponse.json({ status: status.status })
  } catch (error) {
    console.error('Status polling error:', error)
    return NextResponse.json({ status: 'FAILED', error: String(error) })
  }
}
