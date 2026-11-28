import { narration } from '../content/narration.js'

// Shows a narration line on screen: blank lines make new paragraphs,
// and lines starting with "- " become a bulleted list.
export default function Said({ id }) {
  return (narration[id] ?? '').split('\n\n').map((para) => {
    const [lead, ...items] = para.split('\n- ')
    return (
      <div key={para} className="said">
        <p>{lead}</p>
        {items.length > 0 && <ul className="said-list">{items.map((item) => <li key={item}>{item}</li>)}</ul>}
      </div>
    )
  })
}
