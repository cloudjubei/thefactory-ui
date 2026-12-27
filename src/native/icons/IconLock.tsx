import Svg, { Path, Rect } from 'react-native-svg'

export function IconLock({ size = 24, color }: { size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color={color}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Rect x="5" y="11" width="14" height="10" rx="2" stroke="#F59E0B" strokeWidth="2" />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="#3B82F6" strokeWidth="2" />
    </Svg>
  )
}
