/**
 * Distribui itens que se sobrepõem em colunas lado a lado (como em uma agenda).
 * Cada item recebe a coluna ("col") e o total de colunas do seu grupo ("cols").
 */
export function layoutOverlaps<T extends { start: number; end: number }>(items: T[]): (T & { col: number; cols: number })[] {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end)
  const result: (T & { col: number; cols: number })[] = []

  let cluster: (T & { col: number; cols: number })[] = []
  let columnEnds: number[] = []
  let clusterEnd = -Infinity

  const flush = () => {
    for (const item of cluster) item.cols = columnEnds.length
    result.push(...cluster)
    cluster = []
    columnEnds = []
    clusterEnd = -Infinity
  }

  for (const item of sorted) {
    if (cluster.length > 0 && item.start >= clusterEnd) flush()
    let col = columnEnds.findIndex((end) => end <= item.start)
    if (col === -1) {
      col = columnEnds.length
      columnEnds.push(item.end)
    } else {
      columnEnds[col] = item.end
    }
    cluster.push({ ...item, col, cols: 1 })
    clusterEnd = Math.max(clusterEnd, item.end)
  }
  flush()
  return result
}
