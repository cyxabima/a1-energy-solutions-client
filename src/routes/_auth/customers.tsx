import { useEffect, useState, useCallback } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "sonner"
import {
  IconUsersGroup,
  IconPencil,
  IconSearch,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react"
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from "@/services/customer"
import type { Customer } from "@/services/customer"
import { useAuth } from "@/store/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DataTablePagination } from "@/components/data-table-pagination"

export const Route = createFileRoute("/_auth/customers")({
  component: CustomersPage,
})

function CustomersPage() {
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === "ADMIN"

  const [customers, setCustomers] = useState<Customer[]>([])
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })
  const [isLoading, setIsLoading] = useState(true)

  const [search, setSearch] = useState("")

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [formName, setFormName] = useState("")
  const [formPhone, setFormPhone] = useState("")
  const [formEmail, setFormEmail] = useState("")
  const [formAddress, setFormAddress] = useState("")
  const [formNotes, setFormNotes] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const fetchData = useCallback(async (page = 1) => {
    setIsLoading(true)
    try {
      const params: { page: number; limit: number; search?: string } = {
        page,
        limit: 20,
      }
      if (search.trim()) params.search = search.trim()
      const data = await getCustomers(params)
      setCustomers(data.customers)
      setPagination(data.pagination)
    } catch {
      toast.error("Failed to load customers")
    } finally {
      setIsLoading(false)
    }
  }, [search])

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchData(1)
    }, 300)
    return () => clearTimeout(timeout)
  }, [search, fetchData])

  function openCreate() {
    setEditing(null)
    setFormName("")
    setFormPhone("")
    setFormEmail("")
    setFormAddress("")
    setFormNotes("")
    setFormOpen(true)
  }

  function openEdit(customer: Customer) {
    setEditing(customer)
    setFormName(customer.name)
    setFormPhone(customer.phone ?? "")
    setFormEmail(customer.email ?? "")
    setFormAddress(customer.address ?? "")
    setFormNotes(customer.notes ?? "")
    setFormOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const name = formName.trim()
    if (!name) return

    setIsSubmitting(true)
    try {
      if (editing) {
        await updateCustomer(editing._id, {
          name,
          phone: formPhone.trim(),
          email: formEmail.trim() || undefined,
          address: formAddress.trim(),
          notes: formNotes.trim(),
        })
        toast.success("Customer updated")
      } else {
        await createCustomer({
          name,
          ...(formPhone.trim() && { phone: formPhone.trim() }),
          ...(formEmail.trim() && { email: formEmail.trim() }),
          ...(formAddress.trim() && { address: formAddress.trim() }),
          ...(formNotes.trim() && { notes: formNotes.trim() }),
        })
        toast.success("Customer created")
      }
      setFormOpen(false)
      fetchData(1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await deleteCustomer(deleteTarget._id)
      toast.success("Customer deleted")
      setDeleteTarget(null)
      fetchData(1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete customer")
    } finally {
      setIsDeleting(false)
    }
  }

  const start = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const end = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <IconUsersGroup className="size-6 text-muted-foreground" />
          <h1 className="font-heading text-2xl font-bold">Customers</h1>
        </div>
        <Button onClick={openCreate}>
          <IconPlus data-icon="inline-start" />
          Add Customer
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, phone, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-8"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : customers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
          <IconUsersGroup className="mb-3 size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium text-muted-foreground">No customers found</p>
          <p className="text-xs text-muted-foreground/70">Add your first customer to get started.</p>
        </div>
      ) : (
        <div className="rounded-xl border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead className="hidden lg:table-cell">Address</TableHead>
                <TableHead className="hidden sm:table-cell">Created</TableHead>
                <TableHead className="w-24 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer._id}>
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {customer.phone || "\u2014"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {customer.email || "\u2014"}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell max-w-[200px] truncate text-muted-foreground">
                    {customer.address || "\u2014"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {new Date(customer.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => openEdit(customer)}
                      >
                        <IconPencil />
                      </Button>
                      <AlertDialog
                        open={deleteTarget?._id === customer._id}
                        onOpenChange={(open) => {
                          if (!open) setDeleteTarget(null)
                        }}
                      >
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setDeleteTarget(customer)}
                          >
                            <IconTrash />
                          </Button>
                        )}
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete customer?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete <strong>{customer.name}</strong>.
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel disabled={isDeleting}>
                              Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                              variant="destructive"
                              disabled={isDeleting}
                              onClick={handleDelete}
                            >
                              {isDeleting ? "Deleting..." : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Showing {start}–{end} of {pagination.total}
          </p>
          <DataTablePagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={fetchData}
          />
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={(open) => { if (!open) setFormOpen(false) }}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit Customer" : "Add Customer"}
              </DialogTitle>
              <DialogDescription>
                {editing
                  ? "Update the customer details below."
                  : "Enter the customer details below."}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="customer-name">Name *</Label>
                <Input
                  id="customer-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Full name"
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="customer-phone">Phone</Label>
                <Input
                  id="customer-phone"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="e.g. +94 77 123 4567"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="customer-email">Email</Label>
                <Input
                  id="customer-email"
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="user@example.com"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="customer-address">Address</Label>
                <Input
                  id="customer-address"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="Street, city"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="customer-notes">Notes</Label>
                <Textarea
                  id="customer-notes"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Optional notes"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={!formName.trim() || isSubmitting}>
                {isSubmitting
                  ? "Saving..."
                  : editing ? "Save Changes" : "Create Customer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
