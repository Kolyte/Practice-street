// Always on screen, on every page. Practice Street must never be mistaken
// for a real bank, the NHS, or a real shop.
export default function PracticeBanner() {
  return (
    <div className="practice-banner" role="note">
      <span aria-hidden="true">🎓</span> PRACTICE ONLY: nothing here is real. You can't lose money.
    </div>
  )
}
