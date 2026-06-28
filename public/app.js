const statusButtons = Array.from(document.querySelectorAll('.status-filters button'))
const resultSection = document.querySelector('#resultSection')
const trackingInput = document.querySelector('#tracking')
const searchButton = document.querySelector('#searchButton')

let activeStatus = '全部'
const activeClasses = ['bg-emerald-600', 'text-white']
const inactiveClasses = ['bg-slate-200', 'text-slate-700']

const setButtonStyle = (button, isActive) => {
  button.classList.toggle('bg-emerald-600', isActive)
  button.classList.toggle('text-white', isActive)
  button.classList.toggle('bg-slate-200', !isActive)
  button.classList.toggle('text-slate-700', !isActive)
}

const renderShipments = (shipments) => {
  if (!shipments.length) {
    resultSection.innerHTML = `
      <div class="rounded-[1.5rem] bg-white p-10 text-center text-slate-500 shadow-lg shadow-slate-200/50">
        <p>目前查無資料，請調整條件再試一次。</p>
      </div>
    `
    return
  }

  resultSection.innerHTML = shipments
    .map((shipment) => {
      const progressSteps = [1, 2, 3]
        .map(
          (step) =>
            `<div class="h-2 flex-1 rounded-full ${shipment.progress >= step ? 'bg-emerald-600' : 'bg-slate-200'}"></div>`
        )
        .join('')

      return `
      <article class="rounded-[1.5rem] bg-white p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="text-xl font-semibold text-slate-900">${shipment.service}</h2>
            <p class="text-slate-500">${shipment.tracking}</p>
          </div>
          <span class="inline-flex rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-800">${shipment.stage}</span>
        </div>

        <div class="mt-5 grid gap-3 sm:grid-cols-2">
          <div class="flex justify-between text-slate-600">
            <span>寄件</span>
            <strong class="text-slate-900">${shipment.origin}</strong>
          </div>
          <div class="flex justify-between text-slate-600">
            <span>收件</span>
            <strong class="text-slate-900">${shipment.destination}</strong>
          </div>
        </div>

        <div class="mt-5 flex gap-3">${progressSteps}</div>

        <div class="mt-5 flex flex-col gap-2 text-sm text-slate-600 sm:flex-row sm:justify-between">
          <span>目前位置：${shipment.current}</span>
          <span>最後更新：${shipment.updated}</span>
        </div>
      </article>
    `
    })
    .join('')
}

const loadShipments = async () => {
  const query = trackingInput.value.trim()
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (activeStatus !== '全部') params.set('status', activeStatus)

  const response = await fetch(`/api/shipments?${params.toString()}`)
  if (!response.ok) {
    resultSection.innerHTML = `
      <div class="rounded-[1.5rem] bg-white p-10 text-center text-slate-500 shadow-lg shadow-slate-200/50">
        <p>查詢失敗，請稍後再試。</p>
      </div>
    `
    return
  }

  const data = await response.json()
  renderShipments(data.data)
}

searchButton.addEventListener('click', loadShipments)
trackingInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    loadShipments()
  }
})

statusButtons.forEach((button) => {
  setButtonStyle(button, button.dataset.status === activeStatus)
  button.addEventListener('click', () => {
    activeStatus = button.dataset.status
    statusButtons.forEach((btn) => setButtonStyle(btn, btn === button))
    loadShipments()
  })
})

loadShipments()
