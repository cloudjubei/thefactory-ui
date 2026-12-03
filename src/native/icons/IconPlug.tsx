import Svg, { Path } from 'react-native-svg'

export function IconPlug({ size = 24, color }: { size?: number; color?: string }) {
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
      <Path d="M9 3v4M15 3v4" stroke="#F59E0B" strokeWidth="2" />
      <Path d="M7 7h10v3a5 5 0 0 1-10 0V7z" stroke="#3B82F6" strokeWidth="2" />
      <Path d="M12 15v6" stroke="#A855F7" strokeWidth="2" />
    </Svg>
  )
}
