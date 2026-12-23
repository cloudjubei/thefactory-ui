import Svg, { Path } from 'react-native-svg'

export function IconArrowDownToLine({ size = 24, color }: { size?: number; color?: string }) {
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
      <Path d="M12 3v12M6 9l6 6 6-6M5 20h14" stroke="currentColor" strokeWidth="2" />
    </Svg>
  )
}
