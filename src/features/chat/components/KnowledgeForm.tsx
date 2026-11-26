// The decorative 3D shape drawn on a <canvas> in the chat welcome banner.
import { useEffect, useRef } from 'react'

const canvasPlacement =
  'pointer-events-none absolute top-[1%] right-[1.4%] h-[98%] w-[41%] max-sm:top-[10%] max-sm:right-[-7%] max-sm:h-[80%] max-sm:w-[44%] max-sm:opacity-85'

// Draws a twisted donut (torus) shape out of small four-sided tiles. Far tiles are drawn
// first so near ones cover them. Redraws when the canvas changes size.
// You don't need to understand the math to work on the rest of the app.
export function KnowledgeForm() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    function draw() {
      const context = canvas.getContext('2d')
      if (!context) return
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const pixelRatio = Math.min(devicePixelRatio, 2)
      canvas.width = width * pixelRatio
      canvas.height = height * pixelRatio
      context.scale(pixelRatio, pixelRatio)
      const scale = Math.min(width / 3.35, height / 2.68)
      const tau = Math.PI * 2
      // Grid position (i around the ring, j around the tube) -> screen point x, y and depth z.
      // u and v are those positions as angles; standard names in 3D math.
      function point(i: number, j: number) {
        const u = (i / 112) * tau
        const v = (j / 32) * tau
        const radius = 0.94 + 0.18 * Math.cos(3 * u + 0.5)
        const tube = 0.36 + 0.07 * Math.sin(3 * u)
        const x = (radius + tube * Math.cos(v)) * Math.cos(u)
        const y = (radius + tube * Math.cos(v)) * Math.sin(u)
        const z = tube * Math.sin(v) + 0.42 * Math.sin(2 * u + 0.2)
        const py = y * 0.78 - z * 0.63
        const pz = y * 0.63 + z * 0.78
        return {
          x: width * 0.51 + (x * 0.94 + py * 0.34) * scale,
          y: height * 0.46 + (py * 0.94 - x * 0.34) * scale,
          z: pz,
        }
      }
      const faces = []
      for (let i = 0; i < 112; i++)
        for (let j = 0; j < 32; j++) {
          const corners = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]
          faces.push({
            corners,
            depth: corners.reduce((sum, corner) => sum + corner.z, 0) / 4,
            i,
            j,
          })
        }
      faces.sort((a, b) => a.depth - b.depth)
      for (const { corners, depth, i, j } of faces) {
        const [a, b, c, d] = corners
        const light = Math.max(
          0,
          Math.min(
            1,
            0.48 +
              depth * 0.31 +
              0.19 * Math.cos((i / 112) * tau + 0.4) +
              0.18 * Math.cos((j / 32) * tau),
          ),
        )
        context.beginPath()
        context.moveTo(a.x, a.y)
        context.lineTo(b.x, b.y)
        context.lineTo(c.x, c.y)
        context.lineTo(d.x, d.y)
        context.closePath()
        context.fillStyle =
          'rgb(' +
          Math.round(21 + light * 35) +
          ',' +
          Math.round(43 + light * 43) +
          ',' +
          Math.round(33 + light * 12) +
          ')'
        context.fill()
        context.lineWidth = 0.63
        context.strokeStyle = 'rgba(185,245,137,' + (0.19 + light * 0.76) + ')'
        context.stroke()
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    draw()
    return () => observer.disconnect()
  }, [])
  return <canvas ref={ref} className={canvasPlacement} aria-hidden="true" />
}
