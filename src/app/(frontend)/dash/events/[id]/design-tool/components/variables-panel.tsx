'use client'

import { Button } from '@/components/ui/button'
import { Type, Image as ImageIcon } from 'lucide-react'
import { TEXT_VARIABLES, IMAGE_VARIABLES } from '@/components/canvas/types/canvas-element'

interface VariablesPanelProps {
  onAddTextVariable: (variableType: string, variableName: string) => void
  onAddImageVariable: (variableType: string, variableName: string) => void
}

export default function VariablesPanel({
  onAddTextVariable,
  onAddImageVariable,
}: VariablesPanelProps) {
  return (
    <div className="space-y-4 mt-2">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">Variables</h3>
        <p className="text-xs text-muted-foreground">
          Click to add dynamic placeholders to the canvas
        </p>
      </div>

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium flex items-center gap-1">
          <Type className="w-3 h-3" /> Text Variables
        </p>
        <div className="space-y-1">
          {TEXT_VARIABLES.map((variable) => (
            <Button
              key={variable.id}
              variant="outline"
              size="sm"
              className="w-full justify-start text-xs h-8 font-mono"
              onClick={() => onAddTextVariable(variable.id, variable.displayName)}
            >
              {variable.displayName}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs text-muted-foreground mb-2 font-medium flex items-center gap-1">
          <ImageIcon className="w-3 h-3" /> Image Variables
        </p>
        <div className="space-y-1">
          {IMAGE_VARIABLES.map((variable) => (
            <Button
              key={variable.id}
              variant="outline"
              size="sm"
              className="w-full justify-start text-xs h-8 font-mono"
              onClick={() => onAddImageVariable(variable.id, variable.displayName)}
            >
              {variable.displayName}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
