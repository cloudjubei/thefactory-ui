import Svg, { Path } from 'react-native-svg'

export function IconPin({ size = 24, color }: { size?: number; color?: string }) {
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
      <Path d="M9 3h6l-1 6 4 4H6l4-4z" />
      <Path d="M12 13v8" />
    </Svg>
  )
}
