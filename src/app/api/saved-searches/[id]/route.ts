import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const userId = (session.user as { id: string }).id

  // Verify ownership
  const search = await prisma.savedSearch.findUnique({ where: { id } })
  if (!search || search.userId !== userId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.savedSearch.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const userId = (session.user as { id: string }).id
  const body = await request.json()

  // Verify ownership
  const search = await prisma.savedSearch.findUnique({ where: { id } })
  if (!search || search.userId !== userId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const updated = await prisma.savedSearch.update({
    where: { id },
    data: {
      name: body.name,
      notifyEmail: body.notifyEmail,
      notifySms: body.notifySms,
    },
  })

  return NextResponse.json(updated)
}
