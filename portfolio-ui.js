(() => {
  'use strict'
  const credits = document.querySelector('#credits')
  const open = document.querySelector('[aria-controls="credits"]')
  open.addEventListener('click', () => {
    credits.showModal()
    credits.querySelector('.credit-body').scrollTop = 0
  })
  credits.addEventListener('click', event => {
    if (event.target === credits) credits.close()
  })
  credits.addEventListener('close', () => open.focus({preventScroll: true}))
  const contact = document.querySelector('#contact.popup')
  if (!contact) return
  const note = contact.querySelector('#note')
  const direct = contact.querySelector('.direct')
  const mail = contact.querySelector('#mail')
  const status = contact.querySelector('#mail-status')
  function draft() {
    const body = encodeURIComponent(note.value.replace(/\r?\n/g, '\r\n'))
    mail.href = direct.href + '?subject=Portfolio%20enquiry&body=' + body
    status.textContent = ''
  }
  async function copy(address) {
    const content = address ? direct.textContent : note.value
    if (!content.trim()) {
      note.focus()
      status.textContent = 'Type a message first.'
      return
    }
    try {
      await navigator.clipboard.writeText(content)
      status.textContent = address ? 'Email address copied.' : 'Message copied.'
    } catch {
      if (address) {
        const range = document.createRange()
        range.selectNodeContents(direct)
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
      } else {
        note.focus()
        note.select()
      }
      status.textContent = 'Selected. Use Copy on your device.'
    }
  }
  note.addEventListener('input', draft)
  note.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      mail.click()
    }
  })
  contact.querySelector('#copy-address').onclick = () => copy(true)
  contact.querySelector('#copy-message').onclick = () => copy(false)
  mail.addEventListener('click', () => {
    draft()
    status.textContent = 'If your mail app didn’t open, copy the address and message.'
  })
  draft()
})()
