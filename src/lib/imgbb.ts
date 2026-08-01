const IMGBB_API_KEY = import.meta.env.VITE_IMGBB_API_KEY as string
const IMGBB_UPLOAD_URL = "https://api.imgbb.com/1/upload"

interface ImgBbResponse {
  success: boolean
  data?: {
    url: string
    display_url: string
  }
  error?: {
    message?: string
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export async function uploadToImgBB(file: File): Promise<string> {
  if (!IMGBB_API_KEY) {
    throw new Error("ImgBB API key is not configured")
  }

  const base64 = await fileToBase64(file)
  const rawBase64 = base64.split(",").pop() ?? base64
  const form = new FormData()
  form.append("key", IMGBB_API_KEY)
  form.append("image", rawBase64)

  const res = await fetch(IMGBB_UPLOAD_URL, { method: "POST", body: form })
  const json = (await res.json()) as ImgBbResponse

  if (!res.ok || !json.success || !json.data) {
    throw new Error(json.error?.message ?? "Image upload failed")
  }

  return json.data.url
}
