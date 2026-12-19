const UNREACHABLE = 'Serveur injoignable, réessayez.'

// Every call to the backend goes through here: JSON by default, a file as it is.
// Refusals come back as a 200 carrying { error }, so the console stays clean.
export async function request<T>(path: string, body?: object | File): Promise<T> {
  const isFile = body instanceof File
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { 'X-Quiet-Errors': '1', ...(body && { 'Content-Type': isFile ? body.type : 'application/json' }) },
    body: body && (isFile ? body : JSON.stringify(body)),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || data?.error) throw new Error(data?.error ?? UNREACHABLE)
  return data
}
