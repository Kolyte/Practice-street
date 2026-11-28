import Step from './Step.jsx'
import Icon from './Icon.jsx'

// Shown when a lesson ends with one or more wrong answers. The lesson only
// counts as finished (ticked on the street, in the progress code and on the
// certificate) once every answer is right, so this offers another go.
//
//   items    the questions in the lesson, each { id, from, text, isScam }
//   answers  { [id]: true | false } from this go
export default function LessonRetry({ id = 'lessonNotDone', title = 'Almost there', items, answers, onRetry, onLater, laterText = 'Back to the street' }) {
  const score = items.filter((item) => answers[item.id]).length
  const missed = items.filter((item) => !answers[item.id])
  return (
    <Step id={id} title={title} mood="thinking">
      <div className="practise-score">
        <p className="practise-score-number">{score} <span>of {items.length}</span></p>
        <p>right this time</p>
      </div>
      <p className="list-label">One{missed.length === 1 ? '' : 's'} to look at again</p>
      <ul className="practise-review">
        {missed.map((item) => (
          <li key={item.id}>
            <span className="practise-mark" aria-hidden="true"><Icon name="warning" size="1em" /></span>
            <span>
              <strong>{item.isScam ? 'This was a scam' : 'This was real'}:</strong>{' '}
              {item.from ? `${item.from}: ` : ''}{item.text.length > 130 ? `${item.text.slice(0, 130).replace(/\s+\S*$/, '')}…` : item.text}
            </span>
          </li>
        ))}
      </ul>
      <button className="btn btn-primary" onClick={onRetry}><Icon name="arrow" /> Try again</button>
      <button className="btn btn-secondary" onClick={onLater}>{laterText}</button>
    </Step>
  )
}
