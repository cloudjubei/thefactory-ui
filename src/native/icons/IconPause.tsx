import Svg, { Rect } from 'react-native-svg'

export function IconPause({
  size = 24,
  color = 'currentColor',
  filled = false,
}: {
  size?: number
  color?: string
  /** Two solid bars, for a mark too small for outlined ones. */
  filled?: boolean
}) {
  const drawn = filled ? { fill: color } : { stroke: color, strokeWidth: '2' }
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Rect x="6" y="5" width="4" height="14" {...drawn} />
      <Rect x="14" y="5" width="4" height="14" {...drawn} />
    </Svg>
  )
}
