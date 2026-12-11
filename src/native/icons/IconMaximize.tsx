import Svg, { Polyline } from 'react-native-svg'

export function IconMaximize({ size = 24, color }: { size?: number; color?: string }) {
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
      <Polyline points="9 3 3 3 3 9" />
      <Polyline points="15 3 21 3 21 9" />
      <Polyline points="21 15 21 21 15 21" />
      <Polyline points="9 21 3 21 3 15" />
    </Svg>
  )
}
