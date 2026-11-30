"use client"

import { useRouter } from "next/navigation"

/**
 * Signs out through the site's own session: /api/auth/logout deletes the
 * `sessions` row and clears the `session_token` cookie.
 */
export default function SignOutButton() {
  const router = useRouter()

  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" })
        router.push("/login")
        router.refresh()
      }}
    >
      Sign out
    </button>
  )
}
