"use client"

import { useEffect, useState } from "react"
import { Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import {
  ROUTINE_COLORS,
  type DailyRoutineItem,
  type RoutineColorId,
} from "@/types/pdf"

interface RoutineItemModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: DailyRoutineItem | null
  onCreate: (input: { name: string; colorId: RoutineColorId }) => void
  onUpdate: (
    id: string,
    updates: Partial<Pick<DailyRoutineItem, "name" | "colorId">>
  ) => void
  onDelete: (id: string) => void
}

/**
 * Modal for creating or editing a daily routine item. Mirrors the
 * EventModal's shape (reset local state on open, trash affordance
 * only when editing) so both modals feel consistent inside the
 * Planner.
 */
export function RoutineItemModal({
  open,
  onOpenChange,
  item,
  onCreate,
  onUpdate,
  onDelete,
}: RoutineItemModalProps) {
  const isEditing = item !== null
  const [name, setName] = useState("")
  const [colorId, setColorId] = useState<RoutineColorId>(ROUTINE_COLORS[0].id)

  useEffect(() => {
    if (!open) return
    if (item) {
      setName(item.name)
      setColorId(item.colorId)
    } else {
      setName("")
      setColorId(ROUTINE_COLORS[0].id)
    }
  }, [open, item])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cleaned = name.trim()
    if (!cleaned) return
    if (isEditing && item) {
      onUpdate(item.id, { name: cleaned, colorId })
    } else {
      onCreate({ name: cleaned, colorId })
    }
    onOpenChange(false)
  }

  const handleDelete = () => {
    if (!item) return
    onDelete(item.id)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar hábito" : "Novo hábito"}
          </DialogTitle>
          <DialogDescription>
            Um hábito aparece na sua rotina diária até que você o exclua.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 mt-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="routine-name">Nome</Label>
            <Input
              id="routine-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Ler 20 páginas"
              required
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Cor</Label>
            <div className="flex items-center gap-2 flex-wrap">
              {ROUTINE_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColorId(c.id)}
                  aria-pressed={colorId === c.id}
                  aria-label={`Cor ${c.label}`}
                  className={cn(
                    "w-8 h-8 rounded-full border-2 transition-transform",
                    colorId === c.id
                      ? "border-foreground scale-110"
                      : "border-transparent hover:scale-105"
                  )}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between gap-2 mt-2">
            {isEditing ? (
              <Button
                type="button"
                variant="ghost"
                onClick={handleDelete}
                className="text-destructive hover:text-destructive hover:bg-destructive/10 sm:mr-auto"
              >
                <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                Excluir
              </Button>
            ) : (
              <span className="hidden sm:block sm:mr-auto" />
            )}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={!name.trim()}>
                {isEditing ? "Salvar" : "Adicionar"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
