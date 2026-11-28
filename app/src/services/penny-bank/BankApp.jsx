import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { Coach } from '../../components/Penny.jsx'
import ReadAloud from '../../components/ReadAloud.jsx'
import { narration } from '../../content/narration.js'
import { useLessonState } from '../../router.jsx'

// Penny Bank, made to look and work like a real UK banking app, so what
// learners practise here carries over to their own bank's app.

const money = (n) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)

// The app's frame: the bank's bar across the top, then the screen
export function BankScreen({ title, step, children, className = '' }) {
  return (
    <section className={`bk ${className}`} aria-label="Penny Bank (practice)">
      <div className="bk-bar">
        <span className="bk-logo" aria-hidden="true">P</span>
        <span className="bk-name">Penny Bank</span>
        <span className="practice-chip">PRACTICE</span>
        <span className="bk-secure"><Icon name="lock" size="1em" label="Secure" /><span className="bk-secure-word" aria-hidden="true">Secure</span></span>
      </div>
      <div className="bk-body">
        {step && <p className="bk-step">{step}</p>}
        {title && <h3 className="bk-title">{title}</h3>}
        {children}
      </div>
    </section>
  )
}

// The first screen of the app
export function BankWelcome({ onOpen }) {
  return (
    <BankScreen className="bk-welcome">
      <div className="bk-hero">
        <span className="bk-logo bk-logo-big" aria-hidden="true">P</span>
        <p className="bk-hero-title">Banking made simple</p>
        <p className="bk-muted">Looking after your pretend pennies since today.</p>
      </div>
      <button className="btn btn-primary" onClick={onOpen}>Open an account</button>
      <button className="btn btn-secondary" disabled>Sign in</button>
      <p className="bk-muted bk-center">You'll make a practice account first.</p>
    </BankScreen>
  )
}

/* ---------- Home: balance, actions, recent payments, and paying someone ---------- */

const START_PAYMENTS = [
  { id: 1, name: 'Corner Market', when: 'Today', amount: -12.4, icon: 'basket' },
  { id: 2, name: 'State Pension', when: 'Yesterday', amount: 869.6, icon: 'coin' },
  { id: 3, name: 'Oakfield Pharmacy', when: 'Mon 24 Nov', amount: -9.35, icon: 'cross' },
  { id: 4, name: 'Water bill', when: 'Fri 21 Nov', amount: -32.0, icon: 'receipt' },
]
const SAVED = [
  { id: 'mary', name: 'Mary Jones', note: 'Mum', sort: '20-11-34', account: '••••5512' },
  { id: 'gas', name: 'Bright Energy', note: 'Gas and electric', sort: '40-02-17', account: '••••0098' },
]
// The pretend details in Daniel's text message
const DANIEL = { name: 'Daniel Price', sort: '23-05-80', account: '41926807', realName: 'D OKAFOR TRADING LTD' }

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function BankHome({ username }) {
  const [balance, setBalance] = useLessonState('balance', 1250)
  const [payments, setPayments] = useLessonState('payments', START_PAYMENTS)
  const [view, setView] = useState('home')
  const [payee, setPayee] = useState(null)
  const [amount, setAmount] = useState('')
  const [form, setForm] = useState({ name: '', sort: '', account: '' })
  const [note, setNote] = useState('')

  const pay = () => {
    const value = Math.round(Number(amount) * 100) / 100
    setBalance((b) => b - value)
    setPayments((list) => [{ id: Date.now(), name: payee.name, when: 'Just now', amount: -value, icon: 'send' }, ...list])
    setView(payee.id === 'daniel' ? 'scammed' : 'sent')
  }
  const restart = () => { setView('home'); setPayee(null); setAmount(''); setForm({ name: '', sort: '', account: '' }) }
  const firstName = username.split(' ')[0] || 'there'

  // Penny's comments during the payment, inside the app
  const penny = (id, mood) => (
    <Coach mood={mood}>
      <p>{narration[id]}</p>
      <ReadAloud id={id} />
    </Coach>
  )

  if (view === 'home') {
    return (
      <BankScreen>
        <p className="bk-hello">{greeting()}, {firstName}</p>
        <div className="bk-account">
          <p className="bk-account-name">Everyday Account</p>
          <p className="bk-account-no">40-12-76 · ••••4821</p>
          <p className="bk-balance">{money(balance)}</p>
          <p className="bk-account-no">Available balance</p>
        </div>
        <div className="bk-actions">
          <button type="button" className="bk-action bk-action-main" onClick={() => setView('who')}>
            <span><Icon name="send" /></span> Pay someone
          </button>
          {[['receipt', 'Statements'], ['card', 'Cards'], ['help', 'Help']].map(([icon, label]) => (
            <button key={label} type="button" className="bk-action" onClick={() => setNote(`${label} isn't part of this practice. Try "Pay someone".`)}>
              <span><Icon name={icon} /></span> {label}
            </button>
          ))}
        </div>
        {note && <p className="bk-note" role="status">{note}</p>}
        <h4 className="bk-subtitle">Recent payments</h4>
        <ul className="bk-list">
          {payments.map((p) => (
            <li key={p.id}>
              <span className="bk-list-icon" aria-hidden="true"><Icon name={p.icon} size="1.1em" /></span>
              <span className="bk-list-text"><strong>{p.name}</strong><span>{p.when}</span></span>
              <span className={`bk-amount ${p.amount > 0 ? 'in' : ''}`}>{p.amount > 0 ? '+' : '−'}{money(Math.abs(p.amount))}</span>
            </li>
          ))}
        </ul>
      </BankScreen>
    )
  }

  if (view === 'who') {
    return (
      <BankScreen title="Who would you like to pay?" step="Pay someone">
        <ul className="bk-payees">
          {SAVED.map((s) => (
            <li key={s.id}>
              <button type="button" className="bk-payee" onClick={() => { setPayee(s); setView('amount') }}>
                <span className="bk-avatar" aria-hidden="true">{s.name.split(' ').map((w) => w[0]).join('')}</span>
                <span className="bk-list-text"><strong>{s.name}</strong><span>{s.note} · {s.sort} · {s.account}</span></span>
                <Icon name="chevron" />
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="bk-payee" onClick={() => setView('new')}>
              <span className="bk-avatar bk-avatar-new" aria-hidden="true"><Icon name="plus" /></span>
              <span className="bk-list-text"><strong>New payee</strong><span>Someone you haven't paid before</span></span>
              <Icon name="chevron" />
            </button>
          </li>
        </ul>
        <button type="button" className="btn btn-secondary" onClick={restart}>Cancel</button>
      </BankScreen>
    )
  }

  if (view === 'new') {
    const ready = form.name.trim() && form.sort.replace(/\D/g, '').length === 6 && form.account.replace(/\D/g, '').length === 8
    return (
      <>
        {penny('payScenario', 'thinking')}
        <div className="sample-msg">
          <p className="msg-from">+44 7700 900461</p>
          <p className="msg-bubble">Hi Gran it's Daniel, I've got a new account. Can you send £50 for my train today? Name Daniel Price, sort code {DANIEL.sort}, account {DANIEL.account}. Thanks xx</p>
        </div>
        <BankScreen title="Add a new payee" step="Pay someone">
          <form className="form" onSubmit={(e) => { e.preventDefault(); if (ready) setView('check-name') }}>
            <label htmlFor="pn">Name on their account</label>
            <input id="pn" className="input" autoComplete="off" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label htmlFor="ps">Sort code (6 numbers)</label>
            <input id="ps" className="input" inputMode="numeric" autoComplete="off" value={form.sort} placeholder="00-00-00" onChange={(e) => setForm({ ...form, sort: e.target.value })} />
            <label htmlFor="pa">Account number (8 numbers)</label>
            <input id="pa" className="input" inputMode="numeric" autoComplete="off" value={form.account} onChange={(e) => setForm({ ...form, account: e.target.value })} />
            <button type="button" className="btn btn-secondary" onClick={() => setForm({ name: DANIEL.name, sort: DANIEL.sort, account: DANIEL.account })}>
              Copy the details from the text for me
            </button>
            <button className="btn btn-primary" disabled={!ready}>Continue</button>
            <button type="button" className="btn btn-secondary" onClick={restart}>Cancel</button>
          </form>
        </BankScreen>
      </>
    )
  }

  if (view === 'check-name') {
    return (
      <>
        <BankScreen title="We checked the name" step="Pay someone">
          <div className="bk-warn" role="alert">
            <Icon name="warning" size="1.6em" />
            <div>
              <strong>The name doesn't match</strong>
              <p>You typed <b>{form.name || DANIEL.name}</b>. The name on this account is <b>{DANIEL.realName}</b>.</p>
              <p>If you pay, your money may go to someone else and you may not get it back.</p>
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setView('stopped')}>Don't pay. I'll check with Daniel first</button>
          <button type="button" className="btn btn-secondary" onClick={() => { setPayee({ id: 'daniel', name: DANIEL.realName }); setAmount('50'); setView('questions') }}>
            Continue anyway
          </button>
        </BankScreen>
        {penny('payNoMatch', 'thinking')}
      </>
    )
  }

  if (view === 'amount') {
    const value = Number(amount)
    const ok = value > 0 && value <= balance
    return (
      <BankScreen title={`Pay ${payee.name}`} step="Pay someone">
        <form className="form" onSubmit={(e) => { e.preventDefault(); if (ok) setView('questions') }}>
          <label htmlFor="amt">How much?</label>
          <div className="bk-money-input">
            <span aria-hidden="true">£</span>
            <input id="amt" className="input" inputMode="decimal" autoComplete="off" value={amount} placeholder="0.00"
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} />
          </div>
          {value > balance && <p className="bk-note">That's more than your balance.</p>}
          <button className="btn btn-primary" disabled={!ok}>Continue</button>
          <button type="button" className="btn btn-secondary" onClick={restart}>Cancel</button>
        </form>
      </BankScreen>
    )
  }

  if (view === 'questions') {
    return (
      <BankScreen title="Before you pay" step={`Paying ${money(Number(amount))} to ${payee.name}`}>
        <div className="bk-shield"><Icon name="shield" size="1.6em" /> <span>We ask everyone these questions to protect you from scams.</span></div>
        <p className="bk-question"><strong>Has anyone told you to make this payment, or what to tell us?</strong> This includes texts, calls and messages.</p>
        <button type="button" className="btn btn-primary" onClick={() => setView('bank-stopped')}>Yes, someone asked me to</button>
        <button type="button" className="btn btn-secondary" onClick={pay}>No, it's my own idea. Pay now</button>
      </BankScreen>
    )
  }

  // The endings
  const endings = {
    stopped: ['Payment not made', 'shield', 'payStopped', 'cheer'],
    'bank-stopped': ['We stopped this payment', 'shield', 'payCheckStop', 'cheer'],
    scammed: ['Payment sent', 'warning', 'payScammed', 'thinking'],
    sent: [`${money(Number(amount))} sent to ${payee?.name}`, 'check', 'paySent', 'cheer'],
  }
  const [title, icon, line, mood] = endings[view]
  return (
    <>
      <BankScreen>
        <div className={`bk-result bk-result-${view}`}>
          <span className="bk-result-icon" aria-hidden="true"><Icon name={icon} size="2em" /></span>
          <p className="bk-result-title">{title}</p>
          <p className="bk-muted">Balance: {money(balance)}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={restart}><Icon name="home" /> Back to my account</button>
      </BankScreen>
      {penny(line, mood)}
    </>
  )
}
