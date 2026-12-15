const UNREACHABLE = 'Serveur injoignable, réessayez.'

// Every call to the backend goes through here: JSON by default, a file as it is.
export async function request<T>(path: string, body?: object | File): Promise<T> {
  const isFile = body instanceof File
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': isFile ? body.type : 'application/json' } : undefined,
    body: body && (isFile ? body : JSON.stringify(body)),
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? UNREACHABLE)
  return data
}
