"use client"

import type React from "react"

import { ThemeProvider } from "@/components/theme-provider"
import { LanguageProvider } from "@/contexts/language-context"
import { Toaster } from "@/components/ui/toaster"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        {children}
        {/* Without a mounted Toaster every toast() in the app was invisible. */}
        <Toaster />
      </LanguageProvider>
    </ThemeProvider>
  )
}
