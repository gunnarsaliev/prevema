'use client'

import { Button } from '@/components/ui/button'
import { Image as ImageIcon, Type, Upload } from 'lucide-react'

interface DesignToolsPanelProps {
  onAddTextVariable: (variableType: string, variableName: string) => void
  onAddImageVariable: (variableType: string, variableName: string) => void
  textVariables: Array<{ id: string; name: string; displayName: string }>
  imageVariables: Array<{ id: string; name: string; displayName: string }>
  onBackgroundImageUpload: () => void
  participantRoles: Array<{ id: number; name: string }>
  partnerTypes: Array<{ id: number; name: string }>
  selectedRoleIds: number[]
  selectedTypeIds: number[]
  onSelectedRoleIdsChange: (ids: number[]) => void
  onSelectedTypeIdsChange: (ids: number[]) => void
}

export default function DesignToolsPanel({
  onAddTextVariable,
  onAddImageVariable,
  textVariables,
  imageVariables,
  onBackgroundImageUpload,
  participantRoles,
  partnerTypes,
  selectedRoleIds,
  selectedTypeIds,
  onSelectedRoleIdsChange,
  onSelectedTypeIdsChange,
}: DesignToolsPanelProps) {
  return (
    <div className="space-y-4 mt-2">
      <Button
        onClick={onBackgroundImageUpload}
        variant="outline"
        className="h-24 w-full flex-col gap-2 border-dashed"
      >
        <Upload className="size-6" />
        <span>Upload background image</span>
      </Button>

      {(participantRoles.length > 0 || partnerTypes.length > 0) && (
        <div className="space-y-3 border-t pt-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">Template audience</h3>
            <p className="text-xs text-muted-foreground">
              Choose the roles and partner types this template supports.
            </p>
          </div>
          {participantRoles.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Participant roles
              </p>
              <div className="flex flex-wrap gap-2">
                {participantRoles.map((role) => {
                  const selected = selectedRoleIds.includes(role.id)
                  return (
                    <Button
                      key={role.id}
                      type="button"
                      size="sm"
                      variant={selected ? 'default' : 'outline'}
                      onClick={() =>
                        onSelectedRoleIdsChange(
                          selected
                            ? selectedRoleIds.filter((id) => id !== role.id)
                            : [...selectedRoleIds, role.id],
                        )
                      }
                    >
                      {role.name}
                    </Button>
                  )
                })}
              </div>
            </div>
          )}
          {partnerTypes.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Partner types
              </p>
              <div className="flex flex-wrap gap-2">
                {partnerTypes.map((type) => {
                  const selected = selectedTypeIds.includes(type.id)
                  return (
                    <Button
                      key={type.id}
                      type="button"
                      size="sm"
                      variant={selected ? 'default' : 'outline'}
                      onClick={() =>
                        onSelectedTypeIdsChange(
                          selected
                            ? selectedTypeIds.filter((id) => id !== type.id)
                            : [...selectedTypeIds, type.id],
                        )
                      }
                    >
                      {type.name}
                    </Button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Section Header */}
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground">Dynamic variables</h3>
        <p className="text-xs text-muted-foreground">Add dynamic data to your canvas</p>
      </div>

      <div className="space-y-2">
        {[...textVariables, ...imageVariables].map((variable) => {
          const isTextVariable = textVariables.some(({ id }) => id === variable.id)
          return (
            <Button
              key={variable.id}
              type="button"
              variant="outline"
              className="relative h-12 w-full justify-center gap-2 border-2 border-dashed border-blue-400 bg-blue-50 text-blue-900 hover:border-blue-500 hover:bg-blue-100 dark:border-blue-500/70 dark:bg-blue-950/30 dark:text-blue-100 dark:hover:bg-blue-950/50"
              onClick={() =>
                isTextVariable
                  ? onAddTextVariable(variable.id, variable.displayName)
                  : onAddImageVariable(variable.id, variable.displayName)
              }
            >
              <span className="absolute top-0 left-0 bg-blue-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                VAR
              </span>
              {isTextVariable ? (
                <Type className="size-4" aria-label="Text variable" />
              ) : (
                <ImageIcon className="size-4" aria-label="Image variable" />
              )}
              <span className="font-medium">{variable.displayName.replace(/[{}]/g, '')}</span>
            </Button>
          )
        })}
      </div>
    </div>
  )
}
