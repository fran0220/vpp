import { NextRequest } from 'next/server'

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:8787'

async function proxy(request: NextRequest, params: { all?: string[] }) {
  const path = params.all?.join('/') || ''
  const targetUrl = `${AUTH_SERVICE_URL}/api/auth/${path}`

  const incomingHeaders = request.headers
  const headers = new Headers()
  // Forward common headers including cookies
  for (const [k, v] of incomingHeaders.entries()) {
    if (k.toLowerCase() === 'host') continue
    headers.set(k, v)
  }

  const init: RequestInit = {
    method: request.method,
    headers,
    body: request.body, // stream
    redirect: 'manual',
  }

  const res = await fetch(targetUrl, init)

  const responseHeaders = new Headers()
  // Pass through headers (including set-cookie)
  res.headers.forEach((value, key) => responseHeaders.append(key, value))

  return new Response(res.body, {
    status: res.status,
    headers: responseHeaders,
  })
}

export async function GET(request: NextRequest, { params }: { params: { all?: string[] } }) {
  return proxy(request, params)
}
export async function POST(request: NextRequest, { params }: { params: { all?: string[] } }) {
  return proxy(request, params)
}
export async function PUT(request: NextRequest, { params }: { params: { all?: string[] } }) {
  return proxy(request, params)
}
export async function PATCH(request: NextRequest, { params }: { params: { all?: string[] } }) {
  return proxy(request, params)
}
export async function DELETE(request: NextRequest, { params }: { params: { all?: string[] } }) {
  return proxy(request, params)
}
export async function OPTIONS(request: NextRequest, { params }: { params: { all?: string[] } }) {
  return proxy(request, params)
}

