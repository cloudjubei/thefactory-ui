import Svg, { Path } from 'react-native-svg'

export function IconVolumeOff({ size = 24, color }: { size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? 'currentColor'}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M11 5 6 9H3v6h3l5 4V5z" />
      <Path d="M16 9l6 6M22 9l-6 6" />
    </Svg>
  )
}
