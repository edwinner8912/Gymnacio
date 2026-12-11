import { useEffect, useState } from 'react'
import { api } from '../api.js'

// Ícono por grupo muscular cuando la máquina no tiene foto
const ICONS = [
  [/pecho/i, '🏋️'],
  [/espalda|dorsal|remo/i, '🚣'],
  [/pierna|gl[uú]teo|cu[aá]driceps|femoral|gemelo|pantorrilla/i, '🦵'],
  [/hombro/i, '🙆'],
  [/b[ií]ceps|tr[ií]ceps|brazo|antebrazo/i, '💪'],
  [/abdom|core/i, '🔥'],
  [/cardio|bici|caminadora|el[ií]ptica/i, '🏃'],
]
export const muscleIcon = (group = '') => ICONS.find(([re]) => re.test(group))?.[1] ?? '🏋️'

// Caché de fotos ya descargadas (id:versión → object URL)
const cache = new Map()
const listeners = new Set()
let version = 0

/** Llamar después de subir o borrar una foto para que se vuelva a descargar. */
export function invalidatePhoto(machineId) {
  for (const k of cache.keys()) if (k.startsWith(`${machineId}:`)) cache.delete(k)
  version++
  listeners.forEach((l) => l(version))
}

export default function MachinePhoto({ machineId, hasPhoto, muscleGroup, size = 64, className = '' }) {
  const [v, setV] = useState(version)
  const [url, setUrl] = useState(null)

  useEffect(() => {
    listeners.add(setV)
    return () => listeners.delete(setV)
  }, [])

  useEffect(() => {
    let alive = true
    setUrl(null)
    if (!hasPhoto || !machineId) return
    const key = `${machineId}:${v}`
    if (cache.has(key)) {
      setUrl(cache.get(key))
      return
    }
    api.photoBlob(machineId).then((blob) => {
      if (!blob || !alive) return
      const u = URL.createObjectURL(blob)
      cache.set(key, u)
      setUrl(u)
    }).catch(() => {})
    return () => {
      alive = false
    }
  }, [machineId, hasPhoto, v])

  const style = { width: size, height: size, fontSize: size * 0.5 }
  return url ? (
    <img src={url} alt="" className={`machine-photo ${className}`} style={style} />
  ) : (
    <div className={`machine-photo placeholder ${className}`} style={style} aria-hidden="true">
      {muscleIcon(muscleGroup)}
    </div>
  )
}

/** Reduce la foto del celular (pueden ser de 5+ MB) a JPEG de máx. 900 px antes de subirla. */
export async function resizeImage(file, maxSide = 900, quality = 0.8) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la foto'))), 'image/jpeg', quality),
  )
}
