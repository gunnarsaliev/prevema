'use client'

import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Image as ImageIcon } from 'lucide-react'

interface RelationOption {
  id: string | number
  name: string
}

interface BackgroundPanelProps {
  backgroundValue: string
  onBackgroundChange: (value: string) => void
  onBackgroundImageUpload: (file: File) => void
  roles?: RelationOption[]
  partnerTypes?: RelationOption[]
  participantRoleId?: string
  partnerTypeId?: string
  onParticipantRoleChange?: (value: string) => void
  onPartnerTypeChange?: (value: string) => void
}

const GRADIENTS = [
  { name: 'White', colors: ['#FFFFFF', '#FFFFFF'] },
  { name: 'Dark to Light', colors: ['#2C3E50', '#BDC3C7'] },
  { name: 'Orange Gradient', colors: ['#F4A261', '#E76F51'] },
  { name: 'Purple Mix', colors: ['#A855F7', '#EC4899'] },
  { name: 'Blue Purple', colors: ['#6366F1', '#A855F7'] },
  { name: 'Teal Blue', colors: ['#0D9488', '#06B6D4'] },
  { name: 'Green Teal', colors: ['#10B981', '#0D9488'] },
]

const SOLID_COLORS = [
  '#FFFFFF',
  '#2D3436',
  '#636E72',
  '#FF6B6B',
  '#4ECDC4',
  '#45B7D1',
  '#96CEB4',
  '#74B9FF',
  '#A29BFE',
  '#FD79A8',
  '#FDCB6E',
  '#6C5CE7',
]

export default function BackgroundPanel({
  backgroundValue,
  onBackgroundChange,
  onBackgroundImageUpload,
  roles = [],
  partnerTypes = [],
  participantRoleId = '',
  partnerTypeId = '',
  onParticipantRoleChange,
  onPartnerTypeChange,
}: BackgroundPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const selectedColor = backgroundValue.startsWith('#') ? backgroundValue : '#ffffff'

  return (
    <div className="space-y-4 mt-2">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">Background</h3>
        <p className="text-xs text-muted-foreground">Choose a color or upload an image</p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onBackgroundImageUpload(file)
          e.target.value = ''
        }}
      />

      <Button
        variant="outline"
        className="w-full justify-start gap-2 h-10"
        onClick={() => fileInputRef.current?.click()}
      >
        <ImageIcon className="w-4 h-4" />
        <span>Upload Background Image</span>
      </Button>

      <Separator />

      <div className="space-y-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">Template Audience</h3>
          <p className="text-xs text-muted-foreground">
            Restrict this design to specific roles or types
          </p>
        </div>

        <div className="space-y-2">
          <Label>Participant Role (optional)</Label>
          <Select
            value={participantRoleId || 'none'}
            onValueChange={(v) => onParticipantRoleChange?.(v === 'none' ? '' : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a role..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {roles.map((r) => (
                <SelectItem key={String(r.id)} value={String(r.id)}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Partner Type (optional)</Label>
          <Select
            value={partnerTypeId || 'none'}
            onValueChange={(v) => onPartnerTypeChange?.(v === 'none' ? '' : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select a type..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {partnerTypes.map((pt) => (
                <SelectItem key={String(pt.id)} value={String(pt.id)}>
                  {pt.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />

      <div>
        <p className="text-xs text-muted-foreground mb-3 font-medium">Gradients</p>
        <div className="grid grid-cols-7 gap-2">
          {GRADIENTS.map((g, idx) => (
            <button
              key={idx}
              className="w-full aspect-square rounded-full border-2 border-border hover:border-primary transition-all hover:scale-110"
              style={{ background: `linear-gradient(135deg, ${g.colors.join(', ')})` }}
              onClick={() => onBackgroundChange(`linear-gradient(135deg, ${g.colors.join(', ')})`)}
              title={g.name}
            />
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium">Solid Colors</p>
        <div className="grid grid-cols-6 gap-2">
          {SOLID_COLORS.map((color, idx) => (
            <button
              key={idx}
              className={`w-full aspect-square rounded-lg border-2 transition-all hover:scale-110 ${
                selectedColor === color
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-border hover:border-primary/50'
              }`}
              style={{ backgroundColor: color }}
              onClick={() => onBackgroundChange(color)}
              title={color}
            />
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium">Custom Color</p>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={selectedColor}
            onChange={(e) => onBackgroundChange(e.target.value)}
            className="w-12 h-12 rounded-lg cursor-pointer border border-border"
          />
          <input
            type="text"
            value={selectedColor}
            onChange={(e) => {
              if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) {
                onBackgroundChange(e.target.value)
              }
            }}
            className="flex-1 px-3 py-2 text-sm border border-border rounded-md bg-background"
            placeholder="#000000"
          />
        </div>
      </div>
    </div>
  )
}
