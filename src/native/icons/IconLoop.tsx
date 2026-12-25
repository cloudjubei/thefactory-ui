import Svg, { Circle, Path } from 'react-native-svg'

export function IconLoop({ size = 24, color }: { size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M4.5 10.5A8 8 0 0 1 18.5 7.2" stroke="#0073ea" />
      <Path d="M19 3.5v4.2h-4.2" stroke="#22D3EE" />
      <Path d="M19.5 13.5A8 8 0 0 1 5.5 16.8" stroke="#A855F7" />
      <Path d="M5 20.5v-4.2h4.2" stroke="#F59E0B" />
      <Circle cx="12" cy="12" r="2" fill="#10B981" />
    </Svg>
  )
}
