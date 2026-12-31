import { TextInput } from '../ui/Field'

interface CampoTituloProps {
  value: string
  onChange: (v: string) => void
  /** Enter (o «Listo» en el teclado del celular) guarda. */
  onEnter: () => void
  placeholder?: string
  autoFocus?: boolean
}

/**
 * El título: lo primero y lo más grande de cualquier formulario de añadir. Va arriba del
 * todo para que se vea con el teclado abierto.
 */
export function CampoTitulo({ value, onChange, onEnter, placeholder, autoFocus = true }: CampoTituloProps) {
  return (
    <TextInput
      aria-label="Título"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        // `isComposing`: ese Enter acepta la sugerencia del teclado, no el formulario.
        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
        e.preventDefault()
        onEnter()
      }}
      placeholder={placeholder}
      autoFocus={autoFocus}
      autoComplete="off"
      enterKeyHint="done"
      // `!`: los campos van a 16 px en el celular por una regla de index.css más específica.
      // Un solo aro al enfocar: está casi siempre enfocado y el doble de los demás campos
      // (borde + contorno) pesaba mucho en este tamaño.
      className="h-14 shrink-0 px-4 !text-section outline-none placeholder:font-medium focus:ring-1 focus:ring-primary"
    />
  )
}
