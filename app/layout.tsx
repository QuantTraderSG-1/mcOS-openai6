import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Main Character OS',
  description: 'Your life is an RPG. Time to actually play it.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
