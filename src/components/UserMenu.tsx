'use client'

import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'

export default function UserMenu() {
  const { data: session, status } = useSession()

  if (status === 'loading') {
    return <div className="w-20 h-8 bg-gray-800 rounded animate-pulse" />
  }

  if (!session) {
    return (
      <div className="flex gap-2">
        <Link href="/auth/signin" className="text-gray-400 hover:text-white text-sm px-3 py-1.5">Sign In</Link>
        <Link href="/auth/register" className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-3 py-1.5 rounded-lg transition-colors">Register</Link>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <Link href="/saved-searches" className="text-gray-400 hover:text-white text-sm px-2 py-1 rounded hover:bg-gray-800 transition-colors">
        🔔 Saved
      </Link>
      <Link href="/bids" className="text-gray-400 hover:text-white text-sm px-2 py-1 rounded hover:bg-gray-800 transition-colors">
        Bids
      </Link>
      <span className="text-gray-400 text-sm">{session.user?.name || session.user?.email}</span>
      <button onClick={() => signOut()} className="text-gray-500 hover:text-gray-300 text-sm px-2 py-1 rounded hover:bg-gray-800 transition-colors">
        Sign Out
      </button>
    </div>
  )
}
