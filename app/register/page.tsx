"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2 } from "lucide-react"

export default function RegisterPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "student",
    childAdmissionNumber: "",
  })
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [loading, setLoading] = useState(false)

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (formData.password !== formData.confirmPassword) {
      setError("Les deux mots de passe ne correspondent pas.")
      return
    }

    if (formData.password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.")
      return
    }

    setLoading(true)

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          role: formData.role,
          childAdmissionNumber: formData.role === "parent" ? formData.childAdmissionNumber : undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "L’inscription n’a pas abouti. Réessayez dans un instant.")
        return
      }

      setSuccess(data.message || "Compte créé. Vous allez être redirigé vers la connexion.")
      setTimeout(() => {
        router.push("/login")
      }, 2000)
    } catch (err) {
      setError("Une erreur est survenue. Veuillez réessayer.")
      console.error("Registration error:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Créer un compte</CardTitle>
          <CardDescription className="text-center">
            Rejoignez l’African Business School (ABS) et commencez votre parcours.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="bg-green-50 text-green-900 border-green-200">
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Prénom</Label>
                <Input
                  id="firstName"
                  placeholder="Aminata"
                  value={formData.firstName}
                  onChange={(e) => handleChange("firstName", e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">Nom</Label>
                <Input
                  id="lastName"
                  placeholder="Traoré"
                  value={formData.lastName}
                  onChange={(e) => handleChange("lastName", e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="prenom.nom@abs-univ.com"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone (facultatif)</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+223 00 00 00 00"
                value={formData.phone}
                onChange={(e) => handleChange("phone", e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Je suis</Label>
              <Select value={formData.role} onValueChange={(value) => handleChange("role", value)} disabled={loading}>
                <SelectTrigger>
                  <SelectValue placeholder="Choisissez votre profil" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Étudiant(e)</SelectItem>
                  <SelectItem value="staff">Membre du personnel</SelectItem>
                  <SelectItem value="parent">Parent ou tuteur</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.role === "parent" && (
              <div className="space-y-2">
                <Label htmlFor="childAdmissionNumber">Numéro d’admission de l’enfant</Label>
                <Input
                  id="childAdmissionNumber"
                  placeholder="ex. ABS-2024-001"
                  value={formData.childAdmissionNumber}
                  onChange={(e) => handleChange("childAdmissionNumber", e.target.value)}
                  disabled={loading}
                />
                <p className="text-xs text-gray-500">
                  Indiquez le numéro d’admission de votre enfant pour demander le rattachement. Un
                  administrateur le valide avant que les notes ne deviennent visibles.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
                required
                disabled={loading}
              />
              <p className="text-xs text-gray-500">Au moins 8 caractères.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={(e) => handleChange("confirmPassword", e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Création du compte…
                </>
              ) : (
                "Créer un compte"
              )}
            </Button>

            <div className="text-center text-sm text-gray-600">
              Vous avez déjà un compte ?{" "}
              <Link href="/login" className="text-blue-600 hover:underline font-medium">
                Connectez-vous ici
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
