const statusButtons = Array.from(document.querySelectorAll('.status-filters button'))
const resultSection = document.querySelector('#resultSection')
const trackingInput = document.querySelector('#tracking')
const searchButton = document.querySelector('#searchButton')

let activeStatus = '全部'

const renderShipments = (shipments) => {
  if (!shipments.length) {
    resultSection.innerHTML = `
      <div class="empty-state">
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
            `<div class="progress-step ${shipment.progress >= step ? 'active' : ''}"></div>`
        )
        .join('')

      return `
      <article class="shipment-card">
        <div class="shipment-head">
          <div>
            <h2>${shipment.service}</h2>
            <p>${shipment.tracking}</p>
          </div>
          <span class="shipment-tag">${shipment.stage}</span>
        </div>

        <div class="shipment-row">
          <span>寄件</span>
          <strong>${shipment.origin}</strong>
        </div>
        <div class="shipment-row">
          <span>收件</span>
          <strong>${shipment.destination}</strong>
        </div>
        <div class="progress-bar">${progressSteps}</div>
        <div class="shipment-meta">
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
      <div class="empty-state">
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
  button.addEventListener('click', () => {
    statusButtons.forEach((btn) => btn.classList.remove('active'))
    button.classList.add('active')
    activeStatus = button.dataset.status
    loadShipments()
  })
})

loadShipments()
