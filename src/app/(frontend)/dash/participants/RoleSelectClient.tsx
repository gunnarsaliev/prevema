'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface RoleSelectClientProps {
  roles: { id: string; name: string }[]
  selectedRoleId?: string
}

export function RoleSelectClient({ roles, selectedRoleId }: RoleSelectClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const handleChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value === 'all') {
      params.delete('roleId')
    } else {
      params.set('roleId', value)
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <Select value={selectedRoleId ?? 'all'} onValueChange={handleChange}>
      <SelectTrigger className="w-44">
        <SelectValue placeholder="All roles" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All roles</SelectItem>
        {roles.map((role) => (
          <SelectItem key={role.id} value={role.id}>
            {role.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
