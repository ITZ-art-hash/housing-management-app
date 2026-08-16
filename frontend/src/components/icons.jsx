const defaultProps = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }

export function PencilIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

export function TrashIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  )
}

export function MenuIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M3 6h18" />
      <path d="M3 12h18" />
      <path d="M3 18h18" />
    </svg>
  )
}

export function ChevronDownIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

export function ChevronLeftIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  )
}

export function ChevronRightIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

export function CheckIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

export function CloseIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M18 6 6 18" />
      <path d="M6 6l12 12" />
    </svg>
  )
}

export function SearchIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  )
}

export function ImageIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-5-5L5 21" />
    </svg>
  )
}

export function EyeIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function EyeOffIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19m-3.27 2.47A10.94 10.94 0 0 1 12 20c-7 0-11-7-11-7a18.5 18.5 0 0 1 4.22-5.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <path d="M1 1l22 22" />
    </svg>
  )
}

export function HomeIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" />
    </svg>
  )
}

export function BuildingIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <rect x="4" y="3" width="16" height="18" rx="1" />
      <path d="M9 21v-4h6v4" />
      <path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" />
    </svg>
  )
}

export function ClipboardIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <rect x="6" y="4" width="12" height="17" rx="1.5" />
      <path d="M9 4a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4v1H9Z" />
      <path d="M9 12h6M9 16h6" />
    </svg>
  )
}

export function HeartIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M20.8 8.6c0 4.4-8.8 10.4-8.8 10.4S3.2 13 3.2 8.6a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z" />
    </svg>
  )
}

export function UserIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </svg>
  )
}

export function ChartIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M4 20V10M12 20V4M20 20v-7" />
      <path d="M2 20h20" />
    </svg>
  )
}

export function UsersIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M16 8.2a3 3 0 1 1 0-5.9" />
      <path d="M17.5 14.3c2.6.6 4 2.6 4 5.7" />
    </svg>
  )
}

export function MailIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 6-10 7L2 6" />
    </svg>
  )
}

export function LockIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

export function LogoutIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  )
}

export function LocateIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  )
}

export function MapPinIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

export function ExpandIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
      <path d="M16 3h3a2 2 0 0 1 2 2v3" />
      <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
    </svg>
  )
}

export function MessageIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
    </svg>
  )
}

export function BadgeCheckIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M12 2 4 6v6c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

export function CollapseIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M9 3v4a2 2 0 0 1-2 2H3" />
      <path d="M21 9h-4a2 2 0 0 1-2-2V3" />
      <path d="M3 15h4a2 2 0 0 1 2 2v4" />
      <path d="M15 21v-4a2 2 0 0 1 2-2h4" />
    </svg>
  )
}

export function CameraIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="14" r="3.5" />
    </svg>
  )
}

export function BedIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M2 9v9" />
      <path d="M2 11h20" />
      <path d="M2 16h20" />
      <path d="M22 9v9" />
      <path d="M6 11V8a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3" />
      <path d="M13 11V9a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2" />
    </svg>
  )
}

export function BathIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M4 12h16a1 1 0 0 1 1 1v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-2a1 1 0 0 1 1-1Z" />
      <path d="M6 12V6a2 2 0 0 1 3.5-1.3" />
      <path d="M4 21v1M18 21v1" />
    </svg>
  )
}

export function LightningIcon(props) {
  return (
    <svg {...defaultProps} {...props}>
      <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
    </svg>
  )
}
