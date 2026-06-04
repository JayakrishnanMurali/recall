import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { TopLoader } from "@/components/top-loader"
import { RecallShell } from "@/components/app-shell/recall-shell"
import { Providers } from "@/components/providers"
import { CookieDialog } from "@/components/cookie-dialog"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "Recall — interview-prep operating system",
  description:
    "A learning system for cracking FAANG in 90 days — built on retrieval, deliberate struggle, and accountability.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background text-foreground">
        <TopLoader />
        <Providers>
          <TooltipProvider delayDuration={200}>
            <RecallShell>{children}</RecallShell>
            <CookieDialog />
          </TooltipProvider>
        </Providers>
        <Toaster position="bottom-right" />
      </body>
    </html>
  )
}
