(() => {
  const tile = document.querySelector('[data-file="trajectory"]')
  const button = document.getElementById('toggle-replay')
  const image = tile.querySelector('img')
  const still = image.getAttribute('src')
  const gif = tile.getAttribute('href')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let playing = !reduced.matches
  function render() {
    const source = playing ? gif : still
    image.src = source
    tile.href = source
    button.textContent = playing ? 'Stop animation' : 'Play animation'
  }
  button.hidden = false
  button.addEventListener('click', () => { playing = !playing; render() })
  reduced.addEventListener('change', () => { playing = !reduced.matches; render() })
  render()
})()
