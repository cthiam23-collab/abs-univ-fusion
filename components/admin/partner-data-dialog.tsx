"use client"

import { useCallback, useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { Trash, Pencil, Plus } from "lucide-react"

interface Partner {
  id: string
  name: string
  email: string
}

interface Project {
  id: string
  title: string
  status: string
  startsOn: string | null
  endsOn: string | null
}

interface Agreement {
  id: string
  reference: string
  kind: string
  status: string
  signedOn: string | null
  expiresOn: string | null
}

interface Intern {
  id: string
  fullName: string
  program: string | null
  status: string
  studentId: string | null
  startsOn: string | null
  endsOn: string | null
}

interface StudentOption {
  id: string
  full_name: string
  admission_number: string
}

const PROJECT_STATUSES = ["planned", "active", "paused", "completed"]
const AGREEMENT_KINDS = ["internship", "mou", "research", "training"]
const AGREEMENT_STATUSES = ["draft", "active", "expired", "terminated"]
const INTERN_STATUSES = ["planned", "active", "completed", "withdrawn"]

type Section = "projects" | "agreements" | "interns"

export default function PartnerDataDialog({
  partner,
  open,
  onOpenChange,
}: {
  partner: Partner | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { toast } = useToast()
  const [section, setSection] = useState<Section>("projects")

  const [projects, setProjects] = useState<Project[]>([])
  const [agreements, setAgreements] = useState<Agreement[]>([])
  const [interns, setInterns] = useState<Intern[]>([])
  const [students, setStudents] = useState<StudentOption[]>([])

  const [loading, setLoading] = useState(false)

  // project form
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [projectForm, setProjectForm] = useState({ title: "", status: "planned", startsOn: "", endsOn: "" })
  const [showProjectForm, setShowProjectForm] = useState(false)

  // agreement form
  const [editingAgreement, setEditingAgreement] = useState<Agreement | null>(null)
  const [agreementForm, setAgreementForm] = useState({ reference: "", kind: "internship", status: "draft", signedOn: "", expiresOn: "" })
  const [showAgreementForm, setShowAgreementForm] = useState(false)

  // intern form
  const [editingIntern, setEditingIntern] = useState<Intern | null>(null)
  const [internForm, setInternForm] = useState({ fullName: "", program: "", status: "active", studentId: "", startsOn: "", endsOn: "" })
  const [showInternForm, setShowInternForm] = useState(false)

  const loadAll = useCallback(async () => {
    if (!partner) return
    setLoading(true)
    try {
      const [pRes, aRes, iRes, sRes] = await Promise.all([
        fetch(`/api/admin/partner-projects?partnerId=${partner.id}`),
        fetch(`/api/admin/partner-agreements?partnerId=${partner.id}`),
        fetch(`/api/admin/partner-interns?partnerId=${partner.id}`),
        fetch(`/api/students?limit=200`),
      ])
      if (pRes.ok) setProjects((await pRes.json()).projects)
      if (aRes.ok) setAgreements((await aRes.json()).agreements)
      if (iRes.ok) setInterns((await iRes.json()).interns)
      if (sRes.ok) {
        const data = await sRes.json()
        setStudents(data.data || [])
      }
    } catch (e) {
      console.error(e)
      toast({ title: "Error", description: "Failed to load partner data", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [partner, toast])

  useEffect(() => {
    if (open && partner) {
      loadAll()
    }
  }, [open, partner, loadAll])

  // reset forms when dialog closes
  useEffect(() => {
    if (!open) {
      setShowProjectForm(false)
      setShowAgreementForm(false)
      setShowInternForm(false)
      setEditingProject(null)
      setEditingAgreement(null)
      setEditingIntern(null)
    }
  }, [open])

  // ---- projects ----
  const saveProject = async () => {
    if (!partner) return
    const body = {
      partnerId: partner.id,
      title: projectForm.title,
      status: projectForm.status,
      startsOn: projectForm.startsOn || null,
      endsOn: projectForm.endsOn || null,
    }
    try {
      const url = editingProject
        ? `/api/admin/partner-projects/${editingProject.id}`
        : `/api/admin/partner-projects`
      const method = editingProject ? "PUT" : "POST"
      const payload = editingProject ? { title: body.title, status: body.status, startsOn: body.startsOn, endsOn: body.endsOn } : body
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Failed")
      if (editingProject) {
        setProjects((cur) => cur.map((p) => (p.id === data.id ? data : p)))
      } else {
        setProjects((cur) => [data, ...cur])
      }
      setShowProjectForm(false)
      setEditingProject(null)
      setProjectForm({ title: "", status: "planned", startsOn: "", endsOn: "" })
      toast({ title: "Saved", description: "Project saved." })
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "Failed", variant: "destructive" })
    }
  }

  const deleteProject = async (id: string) => {
    if (!window.confirm("Delete this project?")) return
    const res = await fetch(`/api/admin/partner-projects/${id}`, { method: "DELETE" })
    if (res.ok) {
      setProjects((cur) => cur.filter((p) => p.id !== id))
      toast({ title: "Deleted", description: "Project deleted." })
    } else {
      const data = await res.json().catch(() => ({}))
      toast({ title: "Error", description: data.error || "Failed", variant: "destructive" })
    }
  }

  const startEditProject = (p: Project) => {
    setEditingProject(p)
    setProjectForm({ title: p.title, status: p.status, startsOn: p.startsOn || "", endsOn: p.endsOn || "" })
    setShowProjectForm(true)
  }

  // ---- agreements ----
  const saveAgreement = async () => {
    if (!partner) return
    const payload = editingAgreement
      ? { reference: agreementForm.reference, kind: agreementForm.kind, status: agreementForm.status, signedOn: agreementForm.signedOn || null, expiresOn: agreementForm.expiresOn || null }
      : { partnerId: partner.id, reference: agreementForm.reference, kind: agreementForm.kind, status: agreementForm.status, signedOn: agreementForm.signedOn || null, expiresOn: agreementForm.expiresOn || null }
    try {
      const url = editingAgreement ? `/api/admin/partner-agreements/${editingAgreement.id}` : `/api/admin/partner-agreements`
      const method = editingAgreement ? "PUT" : "POST"
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Failed")
      if (editingAgreement) setAgreements((cur) => cur.map((a) => (a.id === data.id ? data : a)))
      else setAgreements((cur) => [data, ...cur])
      setShowAgreementForm(false)
      setEditingAgreement(null)
      setAgreementForm({ reference: "", kind: "internship", status: "draft", signedOn: "", expiresOn: "" })
      toast({ title: "Saved", description: "Agreement saved." })
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "Failed", variant: "destructive" })
    }
  }

  const deleteAgreement = async (id: string) => {
    if (!window.confirm("Delete this agreement?")) return
    const res = await fetch(`/api/admin/partner-agreements/${id}`, { method: "DELETE" })
    if (res.ok) {
      setAgreements((cur) => cur.filter((a) => a.id !== id))
      toast({ title: "Deleted", description: "Agreement deleted." })
    } else {
      const data = await res.json().catch(() => ({}))
      toast({ title: "Error", description: data.error || "Failed", variant: "destructive" })
    }
  }

  const startEditAgreement = (a: Agreement) => {
    setEditingAgreement(a)
    setAgreementForm({ reference: a.reference, kind: a.kind, status: a.status, signedOn: a.signedOn || "", expiresOn: a.expiresOn || "" })
    setShowAgreementForm(true)
  }

  // ---- interns ----
  const saveIntern = async () => {
    if (!partner) return
    const payload = editingIntern
      ? { fullName: internForm.fullName, program: internForm.program || null, status: internForm.status, studentId: internForm.studentId || null, startsOn: internForm.startsOn || null, endsOn: internForm.endsOn || null }
      : { partnerId: partner.id, fullName: internForm.fullName, program: internForm.program || null, status: internForm.status, studentId: internForm.studentId || null, startsOn: internForm.startsOn || null, endsOn: internForm.endsOn || null }
    try {
      const url = editingIntern ? `/api/admin/partner-interns/${editingIntern.id}` : `/api/admin/partner-interns`
      const method = editingIntern ? "PUT" : "POST"
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Failed")
      if (editingIntern) setInterns((cur) => cur.map((i) => (i.id === data.id ? data : i)))
      else setInterns((cur) => [data, ...cur])
      setShowInternForm(false)
      setEditingIntern(null)
      setInternForm({ fullName: "", program: "", status: "active", studentId: "", startsOn: "", endsOn: "" })
      toast({ title: "Saved", description: "Intern saved." })
    } catch (e) {
      toast({ title: "Error", description: e instanceof Error ? e.message : "Failed", variant: "destructive" })
    }
  }

  const deleteIntern = async (id: string) => {
    if (!window.confirm("Delete this intern?")) return
    const res = await fetch(`/api/admin/partner-interns/${id}`, { method: "DELETE" })
    if (res.ok) {
      setInterns((cur) => cur.filter((i) => i.id !== id))
      toast({ title: "Deleted", description: "Intern deleted." })
    } else {
      const data = await res.json().catch(() => ({}))
      toast({ title: "Error", description: data.error || "Failed", variant: "destructive" })
    }
  }

  const startEditIntern = (i: Intern) => {
    setEditingIntern(i)
    setInternForm({ fullName: i.fullName, program: i.program || "", status: i.status, studentId: i.studentId || "", startsOn: i.startsOn || "", endsOn: i.endsOn || "" })
    setShowInternForm(true)
  }

  if (!partner) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[720px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Partner data — {partner.name}</DialogTitle>
          <DialogDescription>{partner.email}</DialogDescription>
        </DialogHeader>

        <div className="flex gap-2 mb-4">
          {(["projects", "agreements", "interns"] as Section[]).map((s) => (
            <Button key={s} variant={section === s ? "default" : "outline"} size="sm" onClick={() => setSection(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Button>
          ))}
        </div>

        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}

        {section === "projects" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => { setEditingProject(null); setProjectForm({ title: "", status: "planned", startsOn: "", endsOn: "" }); setShowProjectForm(true) }}>
                <Plus className="h-4 w-4 mr-1" /> New project
              </Button>
            </div>
            {showProjectForm && (
              <div className="border rounded p-3 space-y-2">
                <div className="space-y-1">
                  <Label>Title</Label>
                  <Input value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label>Status</Label>
                    <Select value={projectForm.status} onValueChange={(v) => setProjectForm({ ...projectForm, status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{PROJECT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Starts</Label>
                    <Input type="date" value={projectForm.startsOn} onChange={(e) => setProjectForm({ ...projectForm, startsOn: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Ends</Label>
                    <Input type="date" value={projectForm.endsOn} onChange={(e) => setProjectForm({ ...projectForm, endsOn: e.target.value })} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={saveProject}>Save</Button>
                  <Button size="sm" variant="outline" onClick={() => { setShowProjectForm(false); setEditingProject(null) }}>Cancel</Button>
                </div>
              </div>
            )}
            <div className="space-y-2">
              {projects.map((p) => (
                <div key={p.id} className="flex items-center justify-between border rounded p-2">
                  <div>
                    <p className="font-medium">{p.title}</p>
                    <p className="text-xs text-muted-foreground">{p.status} · {p.startsOn || "—"} → {p.endsOn || "—"}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => startEditProject(p)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteProject(p.id)}><Trash className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
              {projects.length === 0 && <p className="text-sm text-muted-foreground">No projects.</p>}
            </div>
          </div>
        )}

        {section === "agreements" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => { setEditingAgreement(null); setAgreementForm({ reference: "", kind: "internship", status: "draft", signedOn: "", expiresOn: "" }); setShowAgreementForm(true) }}>
                <Plus className="h-4 w-4 mr-1" /> New agreement
              </Button>
            </div>
            {showAgreementForm && (
              <div className="border rounded p-3 space-y-2">
                <div className="space-y-1">
                  <Label>Reference</Label>
                  <Input value={agreementForm.reference} onChange={(e) => setAgreementForm({ ...agreementForm, reference: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label>Kind</Label>
                    <Select value={agreementForm.kind} onValueChange={(v) => setAgreementForm({ ...agreementForm, kind: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{AGREEMENT_KINDS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Status</Label>
                    <Select value={agreementForm.status} onValueChange={(v) => setAgreementForm({ ...agreementForm, status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{AGREEMENT_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Signed</Label>
                    <Input type="date" value={agreementForm.signedOn} onChange={(e) => setAgreementForm({ ...agreementForm, signedOn: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Expires</Label>
                  <Input type="date" value={agreementForm.expiresOn} onChange={(e) => setAgreementForm({ ...agreementForm, expiresOn: e.target.value })} />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={saveAgreement}>Save</Button>
                  <Button size="sm" variant="outline" onClick={() => { setShowAgreementForm(false); setEditingAgreement(null) }}>Cancel</Button>
                </div>
              </div>
            )}
            <div className="space-y-2">
              {agreements.map((a) => (
                <div key={a.id} className="flex items-center justify-between border rounded p-2">
                  <div>
                    <p className="font-medium">{a.reference}</p>
                    <p className="text-xs text-muted-foreground">{a.kind} · {a.status} · signed {a.signedOn || "—"} · expires {a.expiresOn || "—"}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => startEditAgreement(a)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteAgreement(a.id)}><Trash className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
              {agreements.length === 0 && <p className="text-sm text-muted-foreground">No agreements.</p>}
            </div>
          </div>
        )}

        {section === "interns" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => { setEditingIntern(null); setInternForm({ fullName: "", program: "", status: "active", studentId: "", startsOn: "", endsOn: "" }); setShowInternForm(true) }}>
                <Plus className="h-4 w-4 mr-1" /> New intern
              </Button>
            </div>
            {showInternForm && (
              <div className="border rounded p-3 space-y-2">
                <div className="space-y-1">
                  <Label>Full name</Label>
                  <Input value={internForm.fullName} onChange={(e) => setInternForm({ ...internForm, fullName: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Program</Label>
                    <Input value={internForm.program} onChange={(e) => setInternForm({ ...internForm, program: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Status</Label>
                    <Select value={internForm.status} onValueChange={(v) => setInternForm({ ...internForm, status: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{INTERN_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Linked student (optional)</Label>
                  <Select value={internForm.studentId || "none"} onValueChange={(v) => setInternForm({ ...internForm, studentId: v === "none" ? "" : v })}>
                    <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {students.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name} ({s.admission_number})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Starts</Label>
                    <Input type="date" value={internForm.startsOn} onChange={(e) => setInternForm({ ...internForm, startsOn: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <Label>Ends</Label>
                    <Input type="date" value={internForm.endsOn} onChange={(e) => setInternForm({ ...internForm, endsOn: e.target.value })} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={saveIntern}>Save</Button>
                  <Button size="sm" variant="outline" onClick={() => { setShowInternForm(false); setEditingIntern(null) }}>Cancel</Button>
                </div>
              </div>
            )}
            <div className="space-y-2">
              {interns.map((i) => (
                <div key={i.id} className="flex items-center justify-between border rounded p-2">
                  <div>
                    <p className="font-medium">{i.fullName}</p>
                    <p className="text-xs text-muted-foreground">{i.program || "—"} · {i.status} · {i.startsOn || "—"} → {i.endsOn || "—"}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => startEditIntern(i)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteIntern(i.id)}><Trash className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
              {interns.length === 0 && <p className="text-sm text-muted-foreground">No interns.</p>}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
