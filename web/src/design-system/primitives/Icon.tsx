// lucide-react 统一线性图标封装（strokeWidth=1.65，取代 342 行手写 SVG 与全部 Emoji UI 图标）
import {
  AlertCircle,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  BookMarked,
  BookOpen,
  Briefcase,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  Code,
  Columns2,
  Command,
  Copy,
  Diamond,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Folder,
  GitCompareArrows,
  Globe,
  GripVertical,
  Heart,
  Highlighter,
  History,
  Image,
  Italic,
  KeyRound,
  Laptop,
  Layers,
  LayoutGrid,
  Link2,
  List,
  ListOrdered,
  Lock,
  LogOut,
  Mail,
  Maximize2,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  Mic,
  Minimize2,
  Minus,
  Moon,
  MoreHorizontal,
  Move,
  Palette,
  PanelLeft,
  PanelRight,
  Pause,
  PencilLine,
  Play,
  Plus,
  Printer,
  Quote,
  Redo2,
  RefreshCw,
  Scan,
  Search,
  Share2,
  Shield,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Table2,
  Terminal,
  Trash2,
  Undo2,
  Upload,
  User,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from 'lucide-react'
import type { SVGProps } from 'react'

export type IconName =
  | 'sun'
  | 'moon'
  | 'sparkles'
  | 'heart'
  | 'heart-filled'
  | 'edit'
  | 'trash'
  | 'copy'
  | 'share'
  | 'link'
  | 'check'
  | 'x'
  | 'chevron-down'
  | 'chevron-up'
  | 'chevron-left'
  | 'chevron-right'
  | 'arrow-up'
  | 'arrow-down'
  | 'arrow-left'
  | 'arrow-right'
  | 'external-link'
  | 'plus'
  | 'minus'
  | 'search'
  | 'sliders'
  | 'download'
  | 'printer'
  | 'file-text'
  | 'image'
  | 'history'
  | 'layers'
  | 'briefcase'
  | 'folder'
  | 'user'
  | 'upload'
  | 'cloud'
  | 'grip'
  | 'more-horizontal'
  | 'book-open'
  | 'layout-grid'
  | 'table'
  | 'alert-circle'
  | 'shield'
  | 'key'
  | 'refresh'
  | 'log-out'
  | 'sidebar'
  | 'panel-left'
  | 'panel-right'
  | 'wand'
  | 'command'
  | 'diamond'
  | 'list'
  | 'zoom-in'
  | 'zoom-out'
  | 'maximize'
  | 'eye'
  | 'eye-off'
  | 'move'
  | 'bold'
  | 'italic'
  | 'code'
  | 'columns'
  | 'highlighter'
  | 'list-ordered'
  | 'quote'
  | 'undo'
  | 'redo'
  | 'align-left'
  | 'align-center'
  | 'align-right'
  | 'align-justify'
  | 'comment'
  | 'comment-add'
  | 'mic'
  | 'check-check'
  | 'playbook'
  | 'minimize'
  | 'lock'
  | 'laptop'
  | 'terminal'
  | 'menu'
  | 'check-circle'
  | 'globe'
  | 'play'
  | 'pause'
  | 'skip-back'
  | 'skip-forward'
  | 'box-select'
  | 'git-compare'
  | 'palette'
  | 'mail'

const ICON_MAP: Record<Exclude<IconName, 'heart-filled'>, LucideIcon> = {
  sun: Sun,
  moon: Moon,
  sparkles: Sparkles,
  heart: Heart,
  edit: PencilLine,
  trash: Trash2,
  copy: Copy,
  share: Share2,
  link: Link2,
  check: Check,
  x: X,
  'chevron-down': ChevronDown,
  'chevron-up': ChevronUp,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'external-link': ExternalLink,
  plus: Plus,
  minus: Minus,
  search: Search,
  sliders: SlidersHorizontal,
  download: Download,
  printer: Printer,
  'file-text': FileText,
  image: Image,
  history: History,
  layers: Layers,
  briefcase: Briefcase,
  folder: Folder,
  user: User,
  upload: Upload,
  cloud: Cloud,
  grip: GripVertical,
  'more-horizontal': MoreHorizontal,
  'book-open': BookOpen,
  'layout-grid': LayoutGrid,
  table: Table2,
  'alert-circle': AlertCircle,
  shield: Shield,
  key: KeyRound,
  refresh: RefreshCw,
  'log-out': LogOut,
  sidebar: PanelLeft,
  'panel-left': PanelLeft,
  'panel-right': PanelRight,
  wand: Wand2,
  command: Command,
  diamond: Diamond,
  list: List,
  'zoom-in': ZoomIn,
  'zoom-out': ZoomOut,
  maximize: Maximize2,
  eye: Eye,
  'eye-off': EyeOff,
  move: Move,
  bold: Bold,
  italic: Italic,
  code: Code,
  columns: Columns2,
  highlighter: Highlighter,
  'list-ordered': ListOrdered,
  quote: Quote,
  undo: Undo2,
  redo: Redo2,
  'align-left': AlignLeft,
  'align-center': AlignCenter,
  'align-right': AlignRight,
  'align-justify': AlignJustify,
  comment: MessageSquare,
  'comment-add': MessageSquarePlus,
  mic: Mic,
  'check-check': CheckCheck,
  playbook: BookMarked,
  minimize: Minimize2,
  lock: Lock,
  laptop: Laptop,
  terminal: Terminal,
  menu: Menu,
  'check-circle': CheckCircle2,
  globe: Globe,
  play: Play,
  pause: Pause,
  'skip-back': SkipBack,
  'skip-forward': SkipForward,
  'box-select': Scan,
  'git-compare': GitCompareArrows,
  palette: Palette,
  mail: Mail,
}

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number
}

export function Icon({ name, size = 15, className = '', ...rest }: IconProps) {
  if (name === 'heart-filled') {
    return (
      <Heart
        size={size}
        strokeWidth={1.65}
        fill="currentColor"
        aria-hidden="true"
        className={`shrink-0 inline-block ${className}`}
        {...rest}
      />
    )
  }
  const Comp = ICON_MAP[name]
  return (
    <Comp
      size={size}
      strokeWidth={1.65}
      aria-hidden="true"
      className={`shrink-0 inline-block ${className}`}
      {...rest}
    />
  )
}
