import { AsyncState, Badge, Button } from '../../../shared/ui/index.js'

export function GrammarMastery({ mastery, href }) {
  const { loading, data, error, retry } = mastery
  return <section aria-label="Tiến độ điểm ngữ pháp" aria-busy={loading}>
    {loading ? <AsyncState state="loading" title="Đang tải mức thuộc…" /> : data ?
      <div role="status" aria-live="polite">
        <Badge>Mức thuộc {data.mastery_level}/5</Badge>
        {data.due_on ? <p>Hạn ôn <time dateTime={data.due_on}>{data.due_on.split('-').reverse().join('/')}</time></p>
          : <p>Chưa có hạn ôn.</p>}
      </div> : error ? <AsyncState state={[401, 403].includes(error.status) ? 'forbidden' : 'error'}
        title={error.status === 401 ? 'Đăng nhập để xem tiến độ' : 'Không thể tải tiến độ điểm ngữ pháp'}
        description={error.message}
        action={error.status === 401 ? <a href={href('account', 'login', 'guest')}>Đăng nhập</a> :
          error.status !== 403 && <Button variant="secondary" onClick={retry}>Thử lại tiến độ</Button>} /> : null}
  </section>
}
