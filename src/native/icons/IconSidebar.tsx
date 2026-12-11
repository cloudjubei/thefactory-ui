import Svg, { Path, Rect } from 'react-native-svg'

export function IconSidebar({ size = 24, color }: { size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color={color}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Rect x="3" y="4" width="18" height="16" rx="2" />
      <Path d="M9 4v16" />
      <Path d="M5.5 8h1.5M5.5 11h1.5M5.5 14h1.5" />
    </Svg>
  )
}
