import { AsyncState, Badge, Button } from '../../../shared/ui/index.js'
import { reviewDistance } from '../model/reviewDate.js'

export function GrammarMastery({ mastery, href, label = 'Tiến độ điểm ngữ pháp',
  errorTitle = 'Không thể tải tiến độ điểm ngữ pháp' }) {
  const { loading, data, error, retry } = mastery
  return <section aria-label={label} aria-busy={loading}>
    {loading ? <AsyncState state="loading" title="Đang tải mức thuộc…" /> : data ?
      <div role="status" aria-live="polite">
        <Badge>Mức thuộc {data.mastery_level}/5</Badge>
        {data.due_on ? <p>Hạn ôn <time dateTime={data.due_on}>{data.due_on.split('-').reverse().join('/')}</time> · {reviewDistance(data.due_on)}</p>
          : <p>Chưa có hạn ôn.</p>}
      </div> : error ? <AsyncState state={[401, 403].includes(error.status) ? 'forbidden' : error.status === 404 ? 'empty' : 'error'}
        title={error.status === 401 ? 'Đăng nhập để xem tiến độ' : error.status === 404 ? 'Mục này chưa có tiến độ khả dụng' : errorTitle}
        description={error.message}
        action={error.status === 401 ? <a href={href('account', 'login', 'guest')}>Đăng nhập</a> :
          ![403, 404].includes(error.status) && <Button variant="secondary" onClick={retry}>Thử lại tiến độ</Button>} /> : null}
  </section>
}
