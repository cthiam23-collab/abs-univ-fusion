"use client"

import { useCallback, useEffect, useState } from "react"
import type { UserRole } from "@/lib/types/user"
import { ASSIGNABLE_ROLES, ROLE_LABELS } from "@/lib/roles"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/components/ui/use-toast"
import { Trash, Pencil } from "lucide-react"
import PartnerDataDialog from "@/components/admin/partner-data-dialog"

interface AdminUser {
  id: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
}

const PAGE_SIZE = 10

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all")
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null)
  const [partnerDialogOpen, setPartnerDialogOpen] = useState(false)
  const [partnerForDialog, setPartnerForDialog] = useState<AdminUser | null>(null)
  const [saving, setSaving] = useState(false)
  const [changingRoleFor, setChangingRoleFor] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const fetchUsers = useCallback(async () => {
    try {
      const url = new URL("/api/admin/users", window.location.origin)
      url.searchParams.set("page", String(page))
      url.searchParams.set("role", roleFilter)
      if (debouncedSearch) url.searchParams.set("search", debouncedSearch)

      const response = await fetch(url.toString())
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json()
      setUsers(data.users)
      setTotal(data.total)
    } catch (error) {
      console.error("Error fetching users:", error)
      toast({
        title: "Error",
        description: "Failed to fetch users. Please try again.",
        variant: "destructive",
      })
    }
  }, [page, roleFilter, debouncedSearch, toast])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const saveUser = async () => {
    if (!editingUser) return
    setSaving(true)
    try {
      const response = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editingUser.name, role: editingUser.role }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.error || "Failed to update user")
      }
      setUsers((current) => current.map((u) => (u.id === data.id ? data : u)))
      setEditingUser(null)
      toast({ title: "User Updated", description: "The account has been updated." })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update user.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  /**
   * Changement de rôle depuis la liste, sans ouvrir la fiche : c'est le chemin
   * qui accorde `external_partner`, rôle qu'aucune inscription ne peut donner.
   * L'affichage bouge d'abord (la ligne ne clignote pas), et revient en arrière
   * si l'API refuse — un refus arrive pour de vrai, par exemple quand on tente de
   * se retirer son propre rôle d'admin.
   */
  const changeRole = async (user: AdminUser, role: UserRole) => {
    if (role === user.role) return
    const previous = user.role
    setChangingRoleFor(user.id)
    setUsers((current) => current.map((u) => (u.id === user.id ? { ...u, role } : u)))

    try {
      const response = await fetch("/api/admin/users/role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, role }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.error || "Failed to change role")
      }
      toast({
        title: "Role updated",
        description: `${user.email} is now ${ROLE_LABELS[role]}.`,
      })
    } catch (error) {
      setUsers((current) => current.map((u) => (u.id === user.id ? { ...u, role: previous } : u)))
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to change role.",
        variant: "destructive",
      })
    } finally {
      setChangingRoleFor(null)
    }
  }

  const deleteUser = async (user: AdminUser) => {
    if (!window.confirm(`Delete ${user.email}? Their sessions and reset links go with the account.`)) {
      return
    }
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || "Failed to delete user")
      toast({ title: "User Deleted", description: `${user.email} has been deleted.` })
      setUsers((current) => current.filter((u) => u.id !== user.id))
      setTotal((current) => Math.max(0, current - 1))
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete user.",
        variant: "destructive",
      })
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">User Management</h1>

      <div className="flex flex-col md:flex-row md:items-center gap-2 mb-4">
        <Input
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full md:w-auto"
        />
        <Select
          value={roleFilter}
          onValueChange={(value) => {
            setRoleFilter(value as UserRole | "all")
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full md:w-56">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            {ASSIGNABLE_ROLES.map((role) => (
              <SelectItem key={role} value={role}>
                {ROLE_LABELS[role]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium">{user.name}</TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>
                <Select
                  value={user.role}
                  onValueChange={(role) => void changeRole(user, role as UserRole)}
                  disabled={changingRoleFor === user.id}
                >
                  <SelectTrigger className="h-8 w-[190px]" aria-label={`Role for ${user.email}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSIGNABLE_ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {changingRoleFor === user.id && <p className="mt-1 text-xs text-muted-foreground">Saving…</p>}
              </TableCell>
              <TableCell>{user.isActive ? "Active" : "Inactive"}</TableCell>
              <TableCell>
                <div className="flex gap-2">
                  {user.role === "external_partner" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPartnerForDialog(user)
                        setPartnerDialogOpen(true)
                      }}
                    >
                      Partner data
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => setEditingUser({ ...user })}>
                    <Pencil className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => deleteUser(user)}>
                    <Trash className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
          {users.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                No accounts match this search.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between mt-4">
        <p className="text-sm text-muted-foreground">
          {total} account{total === 1 ? "" : "s"} · page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Changing the role takes effect on the account&apos;s next request:{" "}
              {editingUser?.email}
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={editingUser.role}
                  onValueChange={(role) => setEditingUser({ ...editingUser, role: role as UserRole })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSIGNABLE_ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Partner access is this role and nothing else: an account cannot register as one.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button onClick={saveUser} disabled={saving}>
              {saving ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PartnerDataDialog
        partner={partnerForDialog ? { id: partnerForDialog.id, name: partnerForDialog.name, email: partnerForDialog.email } : null}
        open={partnerDialogOpen}
        onOpenChange={(open) => {
          setPartnerDialogOpen(open)
          if (!open) setPartnerForDialog(null)
        }}
      />
    </div>
  )
}
