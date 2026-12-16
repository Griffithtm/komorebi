import { Table } from '../../../shared/ui/index.js'
import styles from './ClassTable.module.css'

export function ClassTable({ caption, columns, rows, hideCaption = false }) {
  const labeledRows = rows.map((row) => {
    const cells = { ...row }
    for (const { key, label } of columns) {
      if (['detail', 'name', 'class_name', 'title', 'learner_name'].includes(key)) continue
      cells[key] = <><span aria-hidden="true" className={styles.label}>{label}</span>{row[key]}</>
    }
    return cells
  })
  return <div className={styles.frame} data-hide-caption={hideCaption}>
    <Table caption={caption} columns={columns} rows={labeledRows} />
  </div>
}
