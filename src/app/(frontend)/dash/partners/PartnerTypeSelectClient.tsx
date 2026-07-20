'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface PartnerTypeSelectClientProps {
  types: { id: string; name: string }[]
  selectedTypeId?: string
}

export function PartnerTypeSelectClient({ types, selectedTypeId }: PartnerTypeSelectClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const handleChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value === 'all') {
      params.delete('typeId')
    } else {
      params.set('typeId', value)
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <Select value={selectedTypeId ?? 'all'} onValueChange={handleChange}>
      <SelectTrigger className="w-44">
        <SelectValue placeholder="All types" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All types</SelectItem>
        {types.map((type) => (
          <SelectItem key={type.id} value={type.id}>
            {type.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
