import 'next-auth'
import { Role } from '@prisma/client'

declare module 'next-auth' {
  interface User {
    role: string
    clientId: string | null
    clientName: string | null
  }

  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      role: string
      clientId: string | null
      clientName: string | null
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: string
    clientId: string | null
    clientName: string | null
  }
}
