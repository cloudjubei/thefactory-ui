import Svg, { Polyline } from 'react-native-svg'

export function IconCheck({
  size = 24,
  color,
  strokeWidth = 2,
}: {
  size?: number
  color?: string
  strokeWidth?: number
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      strokeWidth={strokeWidth}
    >
      <Polyline points="20 6 9 17 4 12" />
    </Svg>
  )
}
