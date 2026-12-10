import Svg, { Rect, Path } from 'react-native-svg'

export function IconVideoCamera({ size = 24, color }: { size?: number; color?: string }) {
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
      <Rect x="2" y="6" width="14" height="12" rx="2" stroke="#3B82F6" strokeWidth="2" />
      <Path d="M16 10.5l6-3.5v10l-6-3.5" stroke="#A855F7" strokeWidth="2" />
      <Path d="M7.5 9.5v5l4-2.5z" stroke="#F59E0B" strokeWidth="2" />
    </Svg>
  )
}
