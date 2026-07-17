'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Save, Download, ChevronLeft, Loader2 } from 'lucide-react'
import type { Template } from '@/components/canvas/types/canvas-element'

interface EditorTopbarProps {
  templateName: string
  selectedTemplate: Template
  isSaving: boolean
  onNameChange: (name: string) => void
  onTemplateChange: (template: Template) => void
  onSave: () => void
  onExport: () => void
  onBack: () => void
}

const PRESET_TEMPLATES: Template[] = [
  {
    id: 'social-media-square',
    name: '1:1 Social media image',
    backgroundImage: '#ffffff',
    width: 540,
    height: 540,
  },
  {
    id: 'story-16-9',
    name: '16:9 - Story image',
    backgroundImage: '#ffffff',
    width: 960,
    height: 540,
  },
  {
    id: 'social-publication-9-16',
    name: '9:16 - Social media publication',
    backgroundImage: '#ffffff',
    width: 540,
    height: 960,
  },
]

export default function EditorTopbar({
  templateName,
  selectedTemplate,
  isSaving,
  onNameChange,
  onTemplateChange,
  onSave,
  onExport,
  onBack,
}: EditorTopbarProps) {
  const [showCustom, setShowCustom] = useState(false)
  const [customWidth, setCustomWidth] = useState(String(selectedTemplate.width))
  const [customHeight, setCustomHeight] = useState(String(selectedTemplate.height))

  const handleSizeChange = (value: string) => {
    if (value === 'custom') {
      setShowCustom(true)
      return
    }
    setShowCustom(false)
    const preset = PRESET_TEMPLATES.find((t) => t.id === value)
    if (preset) {
      onTemplateChange({ ...preset, backgroundImage: selectedTemplate.backgroundImage })
    }
  }

  const handleCustomApply = () => {
    const w = parseInt(customWidth, 10)
    const h = parseInt(customHeight, 10)
    if (w > 0 && h > 0) {
      onTemplateChange({
        id: 'custom',
        name: 'Custom',
        backgroundImage: selectedTemplate.backgroundImage,
        width: w,
        height: h,
      })
    }
  }

  const currentPresetId =
    PRESET_TEMPLATES.find(
      (t) => t.width === selectedTemplate.width && t.height === selectedTemplate.height,
    )?.id ?? 'custom'

  return (
    <div className="flex items-center gap-3 px-4 py-2 border-b bg-background flex-wrap">
      <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
        <ChevronLeft className="w-4 h-4" />
        Back
      </Button>

      <div className="w-px h-6 bg-border" />

      <Input
        value={templateName}
        onChange={(e) => onNameChange(e.target.value)}
        className="h-8 w-48 text-sm"
        placeholder="Design name"
      />

      <Select value={showCustom ? 'custom' : currentPresetId} onValueChange={handleSizeChange}>
        <SelectTrigger className="h-8 w-52 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRESET_TEMPLATES.map((t) => (
            <SelectItem key={t.id} value={t.id}>
              {t.name} ({t.width}×{t.height})
            </SelectItem>
          ))}
          <SelectItem value="custom">Custom size</SelectItem>
        </SelectContent>
      </Select>

      {showCustom && (
        <div className="flex items-center gap-1">
          <Input
            type="number"
            value={customWidth}
            onChange={(e) => setCustomWidth(e.target.value)}
            className="h-8 w-20 text-sm"
            placeholder="W"
            min={100}
            max={2000}
          />
          <span className="text-muted-foreground text-sm">×</span>
          <Input
            type="number"
            value={customHeight}
            onChange={(e) => setCustomHeight(e.target.value)}
            className="h-8 w-20 text-sm"
            placeholder="H"
            min={100}
            max={2000}
          />
          <Button size="sm" variant="outline" className="h-8" onClick={handleCustomApply}>
            Apply
          </Button>
        </div>
      )}

      <div className="ml-auto flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={onExport} className="gap-1.5 h-8">
          <Download className="w-3.5 h-3.5" />
          Export
        </Button>
        <Button size="sm" onClick={onSave} disabled={isSaving} className="gap-1.5 h-8">
          {isSaving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          Save
        </Button>
      </div>
    </div>
  )
}
