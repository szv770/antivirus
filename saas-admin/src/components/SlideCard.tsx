import {
  Type,
  Image,
  Clock,
  Rss,
  BookOpen,
  Sun,
  Camera,
  FileQuestion,
  Trash2,
} from 'lucide-react'

export interface Slide {
  id: string
  type: string
  title: string
  content?: string
  enabled: boolean
  order: number
}

interface Props {
  slide: Slide
  onDelete: (id: string) => void
  onToggle: (id: string, enabled: boolean) => void
  dragHandleProps?: Record<string, unknown>
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  text: <Type size={14} />,
  image: <Image size={14} />,
  zmanim: <Clock size={14} />,
  rss: <Rss size={14} />,
  hayom_yom: <BookOpen size={14} />,
  tanya: <Sun size={14} />,
  google_photos: <Camera size={14} />,
}

export function SlideCard({ slide, onDelete, onToggle, dragHandleProps = {} }: Props) {
  const icon = TYPE_ICONS[slide.type] ?? <FileQuestion size={14} />

  return (
    <div
      className="flex items-center gap-3 rounded-lg px-3 py-3 group transition-all"
      style={{
        background: slide.enabled ? 'var(--surface)' : 'rgba(255,240,195,0.03)',
        border: `1px solid ${slide.enabled ? 'var(--gold-border)' : 'rgba(212,168,75,0.2)'}`,
      }}
    >
      {/* Drag Handle */}
      <span
        {...dragHandleProps}
        className="cursor-grab active:cursor-grabbing select-none text-lg leading-none"
        style={{ color: 'var(--cream-muted)' }}
        aria-label="Drag to reorder"
      >
        ⠿
      </span>

      {/* Type Icon */}
      <span
        className="shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-xs"
        style={{ background: 'var(--gold-bg)', color: 'var(--gold)', border: '1px solid var(--gold-border)' }}
      >
        {icon}
      </span>

      {/* Title + Preview */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" style={{ color: 'var(--cream)' }}>
          {slide.title || '(Untitled)'}
        </p>
        {slide.content && (
          <p className="text-xs truncate mt-0.5" style={{ color: 'var(--cream-muted)' }}>
            {slide.content}
          </p>
        )}
        <p className="text-xs mt-0.5 capitalize" style={{ color: 'var(--cream-muted)' }}>
          {slide.type.replace(/_/g, ' ')}
        </p>
      </div>

      {/* Toggle */}
      <button
        onClick={() => onToggle(slide.id, !slide.enabled)}
        className="shrink-0 w-10 h-5 rounded-full relative transition-colors"
        style={{ background: slide.enabled ? 'var(--gold)' : 'rgba(239,227,192,0.2)' }}
        aria-label={slide.enabled ? 'Disable slide' : 'Enable slide'}
      >
        <span
          className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
          style={{
            left: slide.enabled ? '22px' : '2px',
            background: slide.enabled ? 'var(--bg)' : 'var(--cream-muted)',
          }}
        />
      </button>

      {/* Delete */}
      <button
        onClick={() => onDelete(slide.id)}
        className="shrink-0 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ color: 'var(--danger)', background: 'rgba(224,64,64,0.12)' }}
        aria-label="Delete slide"
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}
