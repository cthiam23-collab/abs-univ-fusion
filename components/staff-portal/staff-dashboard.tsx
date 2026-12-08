"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, BookOpen, Calendar, MessageSquare } from "lucide-react"
import Link from "next/link"
import type { SessionUser } from "@/lib/session-server"

export function StaffDashboard({ user }: { user: SessionUser }) {
  const [staffData, setStaffData] = useState<{
    totalStudents: number
    assignedCourses: number
    upcomingClasses: number
    unreadMessages: number
  } | null>(null)

  const isStaff = user.role === "admin" || user.role === "staff" || user.role === "teacher"

  useEffect(() => {
    // A wrong-role visitor gets the refusal below; don't spend a request (and a
    // 401 round trip) finding that out.
    if (!isStaff) return

    const fetchStaffData = async () => {
      try {
        const res = await fetch("/api/staff")
        const data = await res.json()
        setStaffData(data)
      } catch (error) {
        console.error("Error fetching staff data:", error)
      }
    }
    fetchStaffData()
  }, [isStaff])

  // Before the data branch: the other way round, a wrong-role visitor sat on
  // "Loading..." until the API answered 401 — and forever if it never did.
  if (!isStaff) {
    return <div>Unauthorized access. Please log in as a staff member.</div>
  }

  if (!staffData) {
    return <div>Loading...</div>
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="mr-2 h-4 w-4" />
            Students
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Total Students: {staffData.totalStudents}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/staff/students">View Students</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BookOpen className="mr-2 h-4 w-4" />
            Courses
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Assigned Courses: {staffData.assignedCourses}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/staff/courses">Manage Courses</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="mr-2 h-4 w-4" />
            Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Upcoming Classes: {staffData.upcomingClasses}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/staff/schedule">View Schedule</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MessageSquare className="mr-2 h-4 w-4" />
            Messages
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Unread Messages: {staffData.unreadMessages}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/staff/messages">View Messages</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export default StaffDashboard
