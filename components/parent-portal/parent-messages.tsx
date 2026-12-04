"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { SessionUser } from "@/lib/session-server"
import { ParentClaimNotice } from "@/components/parent-portal/parent-claim-notice"

interface Message {
  id: string | number
  subject?: string | null
  body?: string | null
  content?: string | null
  sender_name?: string | null
  sender_email?: string | null
  created_at?: string | null
  is_read?: boolean
}

export function ParentMessages({ user }: { user: SessionUser }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [selected, setSelected] = useState<Message | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (user.role !== "parent") return
    const fetchMessages = async () => {
      try {
        const res = await fetch("/api/messages?folder=inbox")
        if (!res.ok) throw new Error("failed")
        const data = await res.json()
        setMessages(Array.isArray(data?.data) ? data.data : [])
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    fetchMessages()
  }, [user.role])

  if (user.role !== "parent") {
    return <div>Unauthorized access. Please log in as a parent.</div>
  }
  if (error) {
    return <div>Unable to load messages. Please try again.</div>
  }
  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="space-y-6">
      <ParentClaimNotice />
      <Card>
        <CardHeader>
          <CardTitle>Messages</CardTitle>
        </CardHeader>
        <CardContent>
          {messages.length === 0 ? (
            <p>No messages in your inbox.</p>
          ) : (
            <ScrollArea className="h-[500px]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-4 border-b cursor-pointer ${m.is_read ? "bg-gray-50" : "bg-white font-semibold"}`}
                  onClick={() => setSelected(m)}
                >
                  <div className="flex justify-between items-center">
                    <span>{m.sender_name ?? m.sender_email ?? "Unknown sender"}</span>
                    <span className="text-sm text-muted-foreground">
                      {m.created_at ? new Date(m.created_at).toLocaleString() : ""}
                    </span>
                  </div>
                  <div>{m.subject ?? "(no subject)"}</div>
                </div>
              ))}
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {selected && (
        <Card>
          <CardHeader>
            <CardTitle>{selected.subject ?? "(no subject)"}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-2">
              From: {selected.sender_name ?? selected.sender_email ?? "Unknown sender"}
              {selected.created_at ? ` · ${new Date(selected.created_at).toLocaleString()}` : ""}
            </p>
            <p>{selected.body ?? selected.content ?? ""}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default ParentMessages