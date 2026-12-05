"use client"

import { useEffect, useState } from "react"
import { ReportsSkeleton } from "@/components/admin-portal/admin-skeletons"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileText, Download, Users, DollarSign, BookOpen, Calendar, BarChart3, PieChart, Activity } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function ReportsPage() {
  const [mounted, setMounted] = useState(false)
  const [reportsData, setReportsData] = useState<any>(null)
  useEffect(() => {
    fetch("/api/admin/reports")
      .then((res) => res.json())
      .then(setReportsData)
      .finally(() => setMounted(true))
  }, [])

  const { toast } = useToast()

  const handleGenerateReport = (reportName: string) => {
    toast({
      title: "Report Generation Started",
      description: `Generating ${reportName}...`,
    })
  }

  if (!mounted) return <ReportsSkeleton />

  if (!reportsData) {
    return <div className="container mx-auto p-6">Loading reports…</div>
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">Reports & Analytics</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Generate comprehensive reports and insights</p>
        </div>
        <div className="flex gap-2">
          <Select value="month" onValueChange={(e) => {}}>
            <SelectTrigger className="w-[180px]">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
              <SelectItem value="custom">Custom Range</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" /> Export All
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Reports</CardTitle>
            <FileText className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportsData?.totalReports ?? 0}</div>
            <p className="text-xs text-gray-500">Generated this month</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Scheduled Reports</CardTitle>
            <Calendar className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportsData?.scheduledReports ?? 0}</div>
            <p className="text-xs text-gray-500">Automated reports</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Custom Dashboards</CardTitle>
            <PieChart className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportsData?.customDashboards ?? 0}</div>
            <p className="text-xs text-gray-500">Active dashboards</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Data Points</CardTitle>
            <Activity className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportsData?.dataPoints ?? 0}</div>
            <p className="text-xs text-gray-500">Tracked metrics</p>
          </CardContent>
        </Card>
      </div>

      {/* Report Categories */}
      {reportsData?.categories.map((category: any) => (
        <Card key={category.title} className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="text-xl font-bold flex items-center gap-3">
              <div className={`${category.color} p-2 rounded-lg`}>
                <Users className="h-5 w-5 text-white" />
              </div>
              {category.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {category.reports.map((report: any) => (
                <Card
                  key={report}
                  className="hover:shadow-md transition-all border-2 border-transparent hover:border-primary"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 mb-1">{report}</h4>
                        <p className="text-sm text-gray-500">Report type</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleGenerateReport(report)}
                        className="ml-2"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}