"use client"

import { useState } from "react"

import { useRouter } from "next/navigation"

import type React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2 } from "lucide-react"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Échec de la connexion")
        return
      }

      // Redirect based on user role. Every `user_role` value needs an entry:
      // a partner sent to /student/dashboard was refused there, and a teacher
      // fell through to the student portal although the staff dashboard accepts
      // `teacher`. An unrecognised role goes to the public site, never into
      // another role's portal.
      const dashboardMap: Record<string, string> = {
        student: "/student/dashboard",
        staff: "/staff/dashboard",
        teacher: "/staff/dashboard",
        parent: "/parent/dashboard",
        admin: "/admin/dashboard",
        external_partner: "/external-partner/dashboard",
      }

      const redirectPath = dashboardMap[data.user.role] || "/"
      router.push(redirectPath)
    } catch (err) {
      setError("Une erreur est survenue. Veuillez réessayer.")
      console.error("Login error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-md p-8 bg-card rounded-lg shadow-lg">
        <h1 className="text-2xl font-bold mb-6 text-center">Connexion</h1>
        <p className="text-center text-muted-foreground mb-4">
          Connectez-vous pour accéder au portail étudiant, personnel, parent ou administrateur de l&apos;African
          Business School (ABS).
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Mot de passe</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Connexion…
              </>
            ) : (
              "Se connecter"
            )}
          </Button>

          <div className="text-center text-sm">
            <Link href="/forgot-password" className="text-blue-600 hover:underline font-medium">
              Mot de passe oublié ?
            </Link>
          </div>

          <div className="text-center text-sm text-gray-600 mt-4">
            Pas encore de compte ?{" "}
            <Link href="/register" className="text-blue-600 hover:underline font-medium">
              Inscrivez-vous ici
            </Link>
          </div>
        </form>
        <Button asChild className="w-full">
          <Link href="/" className="mt-4 block">Retour à l&apos;accueil</Link>
        </Button>
      </div>
    </div>
  )
}
