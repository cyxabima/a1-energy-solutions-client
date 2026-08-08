import { useCallback, useEffect, useRef, useState } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "sonner"
import {
  IconBuildingStore,
  IconSettings,
  IconLock,
  IconUser,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react"
import { changePassword } from "@/services/auth"
import { getBusinessSettings, updateBusinessSettings } from "@/services/settings"
import { useAuth } from "@/store/auth"
import { uploadToImgBB } from "@/lib/imgbb"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const Route = createFileRoute("/_auth/settings")({
  component: SettingsPage,
})

const MAX_AVATAR_SIZE = 5 * 1024 * 1024
const MAX_LOGO_SIZE = 5 * 1024 * 1024
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface BusinessSettingsForm {
  businessName: string
  address: string
  phone: string
  email: string
  vatNumber: string
  footerNote: string
  logoUrl: string
}

const EMPTY_FORM: BusinessSettingsForm = {
  businessName: "",
  address: "",
  phone: "",
  email: "",
  vatNumber: "",
  footerNote: "",
  logoUrl: "",
}

function BusinessSettingsCard() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [form, setForm] = useState<BusinessSettingsForm>(EMPTY_FORM)
  const [updatedAt, setUpdatedAt] = useState<string>()

  const fetchSettings = useCallback(async () => {
    try {
      const s = await getBusinessSettings()
      setForm({
        businessName: s.businessName ?? "",
        address: s.address ?? "",
        phone: s.phone ?? "",
        email: s.email ?? "",
        vatNumber: s.vatNumber ?? "",
        footerNote: s.footerNote ?? "",
        logoUrl: s.logoUrl ?? "",
      })
      setUpdatedAt(s.updatedAt)
    } catch {
      toast.error("Failed to load business settings")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => fetchSettings(), 0)
    return () => clearTimeout(timeout)
  }, [fetchSettings])

  function setField(key: keyof BusinessSettingsForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const emailValid = form.email === "" || EMAIL_REGEX.test(form.email)
  const canSave = !isLoading && !isSaving && form.businessName.trim().length > 0 && emailValid

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file")
      return
    }
    if (file.size > MAX_LOGO_SIZE) {
      toast.error("Image must be under 5MB")
      return
    }
    setIsUploading(true)
    try {
      const url = await uploadToImgBB(file)
      setField("logoUrl", url)
      toast.success("Logo uploaded")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload logo")
    } finally {
      setIsUploading(false)
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!canSave) return

    setIsSaving(true)
    try {
      const saved = await updateBusinessSettings({
        businessName: form.businessName.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        vatNumber: form.vatNumber.trim() || undefined,
        footerNote: form.footerNote.trim() || undefined,
        logoUrl: form.logoUrl.trim() || undefined,
      })
      setForm({
        businessName: saved.businessName ?? "",
        address: saved.address ?? "",
        phone: saved.phone ?? "",
        email: saved.email ?? "",
        vatNumber: saved.vatNumber ?? "",
        footerNote: saved.footerNote ?? "",
        logoUrl: saved.logoUrl ?? "",
      })
      setUpdatedAt(saved.updatedAt)
      toast.success("Business settings saved")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconBuildingStore className="size-5" />
          Business Settings
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="business-name">Business Name</Label>
              <Input
                id="business-name"
                value={form.businessName}
                onChange={(e) => setField("businessName", e.target.value)}
                placeholder="A1 Energy Solutions"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="logo-url">Logo</Label>
              <div className="flex items-center gap-3">
                {form.logoUrl ? (
                  <img
                    src={form.logoUrl}
                    alt="Business logo"
                    className="size-12 shrink-0 rounded object-contain ring-1 ring-foreground/10"
                  />
                ) : (
                  <div className="flex size-12 shrink-0 items-center justify-center rounded bg-muted">
                    <IconBuildingStore className="size-6 text-muted-foreground" />
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <IconUpload data-icon="inline-start" />
                  {isUploading ? "Uploading..." : "Upload Logo"}
                </Button>
              </div>
              <Input
                id="logo-url"
                value={form.logoUrl}
                onChange={(e) => setField("logoUrl", e.target.value)}
                placeholder="https://... or data:image/... (leave blank to keep current)"
                className="mt-1"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={form.address}
                  onChange={(e) => setField("address", e.target.value)}
                  placeholder="Shop address"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  placeholder="Contact number"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  placeholder="Business email"
                />
                {form.email.length > 0 && !emailValid && (
                  <p className="text-xs text-destructive">Enter a valid email address</p>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="vat-number">VAT Number</Label>
                <Input
                  id="vat-number"
                  value={form.vatNumber}
                  onChange={(e) => setField("vatNumber", e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="footer-note">Footer Note</Label>
              <Textarea
                id="footer-note"
                value={form.footerNote}
                onChange={(e) => setField("footerNote", e.target.value)}
                placeholder="Shown at the bottom of printed invoices"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              {updatedAt ? (
                <p className="text-xs text-muted-foreground">
                  Last updated {new Date(updatedAt).toLocaleString()}
                </p>
              ) : (
                <span />
              )}
              <Button type="submit" disabled={!canSave}>
                {isSaving ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

function SettingsPage() {
  const { user, updateProfile } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isAdmin = user?.role === "ADMIN"

  const canSubmit =
    currentPassword.length >= 1 &&
    newPassword.length >= 8 &&
    newPassword.length <= 128 &&
    newPassword === confirmPassword &&
    !isSubmitting

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file")
      return
    }
    if (file.size > MAX_AVATAR_SIZE) {
      toast.error("Image must be under 5MB")
      return
    }

    setIsUploading(true)
    try {
      const url = await uploadToImgBB(file)
      await updateProfile(url)
      toast.success("Profile picture updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload image")
    } finally {
      setIsUploading(false)
    }
  }

  async function handleRemoveAvatar() {
    setIsUploading(true)
    try {
      await updateProfile("")
      toast.success("Profile picture removed")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove picture")
    } finally {
      setIsUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    setIsSubmitting(true)
    try {
      await changePassword({ currentPassword, newPassword })
      toast.success("Password updated successfully")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update password")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <IconSettings className="size-6 text-muted-foreground" />
        <h1 className="font-heading text-2xl font-bold">Settings</h1>
      </div>

      <div className="flex max-w-2xl flex-col gap-6">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconUser className="size-5" />
              Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="size-16 rounded-full object-cover ring-1 ring-foreground/10"
                />
              ) : (
                <div className="flex size-16 items-center justify-center rounded-full bg-muted">
                  <IconUser className="size-7 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0">
                <p className="font-medium">{user?.name}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                {isUploading ? "Uploading..." : "Upload Picture"}
              </Button>
              {user?.avatarUrl && (
                <Button
                  variant="ghost"
                  onClick={handleRemoveAvatar}
                  disabled={isUploading}
                >
                  <IconTrash data-icon="inline-start" />
                  Remove
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {isAdmin && <BusinessSettingsCard />}

        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconLock className="size-5" />
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="current-password">Current Password</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="new-password">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                />
                {newPassword.length > 0 && newPassword.length < 8 && (
                  <p className="text-xs text-destructive">Must be at least 8 characters</p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
                {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                  <p className="text-xs text-destructive">Passwords do not match</p>
                )}
              </div>

              <Button type="submit" disabled={!canSubmit}>
                {isSubmitting ? "Saving..." : "Update Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
