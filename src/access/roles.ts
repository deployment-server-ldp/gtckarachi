import type { Access, FieldAccess, PayloadRequest } from 'payload'

export const ROLES = ['super-admin', 'admin', 'editor', 'author'] as const
export type Role = (typeof ROLES)[number]

type MaybeUser = { role?: Role | null } | null | undefined

export const roleOf = (user: unknown): Role | null =>
  ((user as MaybeUser)?.role as Role | undefined) ?? null

export const hasRole = (user: unknown, ...roles: Role[]): boolean => {
  const role = roleOf(user)
  return role !== null && roles.includes(role)
}

export const isSuperAdmin = (user: unknown) => hasRole(user, 'super-admin')
export const isAdmin = (user: unknown) => hasRole(user, 'super-admin', 'admin')
export const isEditor = (user: unknown) => hasRole(user, 'super-admin', 'admin', 'editor')
export const isStaff = (user: unknown) => hasRole(user, 'super-admin', 'admin', 'editor', 'author')

/* Collection-level access helpers */
export const anyone: Access = () => true
export const authenticated: Access = ({ req }) => Boolean(req.user)
export const adminsOnly: Access = ({ req }) => isAdmin(req.user)
export const superAdminsOnly: Access = ({ req }) => isSuperAdmin(req.user)
export const editorsAndAbove: Access = ({ req }) => isEditor(req.user)
export const staff: Access = ({ req }) => isStaff(req.user)

/** Public visitors only see published documents; logged-in staff see everything. */
export const publishedOrStaff: Access = ({ req }) => {
  if (isStaff(req.user)) return true
  return { _status: { equals: 'published' } }
}

/** Authors may edit their own posts; editors and above may edit any. */
export const editorsOrOwnPosts: Access = ({ req }) => {
  if (isEditor(req.user)) return true
  if (hasRole(req.user, 'author') && req.user) {
    return { authors: { contains: req.user.id } }
  }
  return false
}

export const adminFieldOnly: FieldAccess = ({ req }) => isAdmin(req.user)
export const superAdminFieldOnly: FieldAccess = ({ req }) => isSuperAdmin(req.user)

export const hideFromNonAdmins = ({ user }: { user: PayloadRequest['user'] }) => !isAdmin(user)
export const hideFromNonEditors = ({ user }: { user: PayloadRequest['user'] }) => !isEditor(user)
