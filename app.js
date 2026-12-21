const priceBook = {
  bryansk: {
    cityName: 'Брянск',
    rates: {
      massage: { 30: 1000, 60: 1500, 90: 2300, 120: 3000 },
      fitness: { 30: 1000, 60: 1500 },
      combined: 1000,
    },
    address: 'Брянск · ул. Ромашина, 1',
    map: 'https://yandex.ru/maps/?text=Брянск%2C%20улица%20Ромашина%2C%201',
  },
  moscow: {
    cityName: 'Москва',
    rates: {
      massage: { 30: 2500, 60: 3000, 90: 4000, 120: 5000 },
      fitness: { 30: 2500, 60: 3000 },
      combined: 2500,
    },
    address: 'Москва · ул. Генерала Кузнецова, 13к3',
    map: 'https://yandex.ru/maps/?text=Москва%2C%20улица%20Генерала%20Кузнецова%2C%2013к3',
  },
};

const serviceNames = {
  massage: 'массаж',
  fitness: 'фитнес',
  combined: 'комбинированный сеанс',
  kids: 'профилактический массаж для ребёнка или подростка',
  goods: 'вопрос о товарах и рекомендациях',
};

const durationOptions = {
  massage: [30, 60, 90, 120],
  fitness: [30, 60],
  combined: [],
  kids: [30, 60, 90, 120],
};

let selectedCity = 'bryansk';

const formatPrice = (value) => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;
const cityChoiceButtons = [...document.querySelectorAll('[data-city-choice]')];
const requestCitySelect = document.querySelector('#request-city');
const requestServiceSelect = document.querySelector('#request-service');
const requestDurationSelect = document.querySelector('#request-duration');
const requestDetailsRow = document.querySelector('#request-details-row');
const feedback = document.querySelector('#form-feedback');

function fillDurationSelect(select, service, preferredValue) {
  if (!select) return;
  const available = durationOptions[service] || durationOptions.massage;
  const previous = preferredValue ?? select.value;
  select.replaceChildren();

  if (service === 'combined') {
    const option = new Option('Согласуем заранее', 'agreed');
    select.add(option);
    select.value = 'agreed';
    select.disabled = true;
    return;
  }

  select.disabled = false;
  available.forEach((minutes) => {
    select.add(new Option(`До ${minutes} минут`, String(minutes)));
  });
  select.value = available.includes(Number(previous)) ? String(previous) : String(available[0]);
}

function updatePriceList() {
  const city = priceBook[selectedCity];
  const massageKeys = [30, 60, 90, 120];
  massageKeys.forEach((minutes) => {
    const target = document.querySelector(`[data-price="massage-${minutes}"]`);
    if (target) target.textContent = formatPrice(city.rates.massage[minutes]);
  });
  [30, 60].forEach((minutes) => {
    const target = document.querySelector(`[data-price="fitness-${minutes}"]`);
    if (target) target.textContent = formatPrice(city.rates.fitness[minutes]);
  });
  const combined = document.querySelector('[data-price="combined"]');
  if (combined) combined.textContent = `от ${formatPrice(city.rates.combined)}`;

  const note = document.querySelector('#city-price-note');
  if (note) note.textContent = 'Приём по предварительной записи, минимум за один день.';

  document.querySelectorAll('[data-city-card]').forEach((card) => {
    card.classList.toggle('is-selected', card.dataset.cityCard === selectedCity);
  });

  const bookingAddress = document.querySelector('[data-booking-address]');
  const bookingMap = document.querySelector('[data-booking-map]');
  if (bookingAddress) bookingAddress.textContent = city.address;
  if (bookingMap) bookingMap.href = city.map;
}

function updateCity(city, syncRequest = true) {
  if (!priceBook[city]) return;
  selectedCity = city;
  cityChoiceButtons.forEach((button) => {
    const active = button.dataset.cityChoice === city;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  if (syncRequest) requestCitySelect.value = city;
  updatePriceList();
}

function updateRequestFields() {
  if (!requestServiceSelect || !requestDurationSelect) return;
  const service = requestServiceSelect.value;
  fillDurationSelect(requestDurationSelect, service, requestDurationSelect.value);
  const isGoodsInquiry = service === 'goods';
  if (requestDetailsRow) requestDetailsRow.hidden = isGoodsInquiry;
  const requestDateField = document.querySelector('.request-date-field');
  if (requestDateField) requestDateField.hidden = isGoodsInquiry;
}

function initDateField() {
  const dateField = document.querySelector('#request-date');
  if (!dateField) return;
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateField.min = localDate;
}

function setFeedback(message, isError = false) {
  if (!feedback) return;
  feedback.textContent = message;
  feedback.classList.toggle('is-error', isError);
}

function buildRequestMessage() {
  const city = priceBook[requestCitySelect?.value || selectedCity];
  const service = requestServiceSelect?.value || 'massage';
  const name = document.querySelector('#request-name')?.value.trim();
  const dateValue = document.querySelector('#request-date')?.value;
  const duration = requestDurationSelect?.value;

  if (service === 'goods') {
    return `Здравствуйте, Максим.${name ? ` Меня зовут ${name}.` : ''} Хочу уточнить, какие товары или средства для домашнего восстановления вы рекомендуете. Подскажите, пожалуйста.`;
  }

  const serviceName = serviceNames[service] || serviceNames.massage;
  const durationText = duration === 'agreed' ? 'согласуем длительность заранее' : `до ${duration} минут`;
  const dateText = dateValue
    ? ` Предпочтительная дата — ${new Date(`${dateValue}T00:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}.`
    : '';
  const clientName = name ? ` Меня зовут ${name}.` : '';
  const durationLine = service === 'combined' ? '' : `, длительность — ${durationText}`;

  return `Здравствуйте, Максим.${clientName} Хочу записаться в ${city.cityName} на ${serviceName}${durationLine}.${dateText} Подскажите, пожалуйста, свободное время.`;
}

async function shareOrCopyMessage(message) {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Запись к Максиму Звонарёву', text: message });
      setFeedback('Сообщение открыто в меню отправки. Выберите удобный мессенджер.');
      return;
    } catch (error) {
      if (error?.name === 'AbortError') {
        setFeedback('Отправка отменена. Ничего не сохранено.');
        return;
      }
    }
  }

  try {
    await navigator.clipboard.writeText(message);
    setFeedback('Текст скопирован. Вставьте его в удобный мессенджер и отправьте Максиму.');
  } catch {
    const fallback = document.createElement('textarea');
    fallback.value = message;
    fallback.setAttribute('readonly', '');
    fallback.style.position = 'fixed';
    fallback.style.opacity = '0';
    document.body.append(fallback);
    fallback.select();
    const copied = document.execCommand('copy');
    fallback.remove();
    setFeedback(copied
      ? 'Текст скопирован. Вставьте его в удобный мессенджер и отправьте Максиму.'
      : `Скопируйте текст вручную: ${message}`,
    !copied);
  }
}

// City controls keep the price table and appointment form in sync.
cityChoiceButtons.forEach((button) => {
  button.addEventListener('click', () => updateCity(button.dataset.cityChoice));
});
requestCitySelect?.addEventListener('change', () => updateCity(requestCitySelect.value, false));
requestServiceSelect?.addEventListener('change', updateRequestFields);

// Digital products use a front-end-only checkout demo until a real payment provider is configured.
const productCheckoutDialog = document.querySelector('#product-checkout-dialog');
const productCheckoutForm = document.querySelector('#product-checkout-form');
const productCheckoutSummary = document.querySelector('#product-checkout-summary');
const productDemoPayment = document.querySelector('#product-demo-payment');
const productDemoDelivery = document.querySelector('#product-demo-delivery');
const productDemoDownload = document.querySelector('#product-demo-download');
const productDemoLinkResult = document.querySelector('#product-demo-link-result');
const productDemoFileLink = document.querySelector('#product-demo-file-link');
const productDemoLinkFeedback = document.querySelector('#product-demo-link-feedback');
let selectedDigitalProduct = null;

function resetProductCheckout() {
  productCheckoutForm?.reset();
  if (productCheckoutForm) productCheckoutForm.hidden = false;
  if (productDemoPayment) productDemoPayment.hidden = true;
  if (productDemoDelivery) productDemoDelivery.hidden = true;
  if (productDemoLinkResult) productDemoLinkResult.hidden = true;
  if (productDemoLinkFeedback) productDemoLinkFeedback.textContent = 'Файл — демонстрационная заглушка, видео в нём нет.';
}

document.querySelectorAll('[data-product-buy]').forEach((button) => {
  button.addEventListener('click', () => {
    const card = button.closest('[data-product-title]');
    if (!card || !productCheckoutDialog || typeof productCheckoutDialog.showModal !== 'function') return;
    selectedDigitalProduct = {
      title: card.dataset.productTitle,
      file: card.dataset.productFile,
      filename: card.dataset.productFilename,
    };
    if (!selectedDigitalProduct.title || !selectedDigitalProduct.file || !selectedDigitalProduct.filename) return;
    if (productCheckoutSummary) {
      productCheckoutSummary.textContent = `${selectedDigitalProduct.title} · демонстрационный товар`;
    }
    resetProductCheckout();
    productCheckoutDialog.showModal();
  });
});

productCheckoutForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!selectedDigitalProduct) return;
  productCheckoutForm.hidden = true;
  if (productDemoPayment) productDemoPayment.hidden = false;
});

document.querySelector('#product-demo-back')?.addEventListener('click', () => {
  if (productDemoPayment) productDemoPayment.hidden = true;
  if (productCheckoutForm) productCheckoutForm.hidden = false;
});

document.querySelector('#product-demo-pay')?.addEventListener('click', () => {
  if (!selectedDigitalProduct) return;
  if (productDemoPayment) productDemoPayment.hidden = true;
  if (productDemoDelivery) productDemoDelivery.hidden = false;
  if (productDemoDownload) {
    productDemoDownload.href = selectedDigitalProduct.file;
    productDemoDownload.download = selectedDigitalProduct.filename;
  }
  if (productDemoFileLink) {
    productDemoFileLink.href = selectedDigitalProduct.file;
    productDemoFileLink.textContent = selectedDigitalProduct.file;
  }
});

document.querySelectorAll('[data-product-checkout-close]').forEach((button) => {
  button.addEventListener('click', () => productCheckoutDialog?.close());
});
productCheckoutDialog?.addEventListener('click', (event) => {
  if (event.target === productCheckoutDialog) productCheckoutDialog.close();
});

async function copyProductFileLink() {
  if (!productDemoFileLink || !productDemoLinkFeedback) return;
  const url = new URL(productDemoFileLink.getAttribute('href'), document.baseURI).href;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
    await navigator.clipboard.writeText(url);
    productDemoLinkFeedback.textContent = 'Ссылка скопирована в буфер обмена. Файл всё ещё является демонстрационной заглушкой.';
  } catch {
    const fallback = document.createElement('textarea');
    fallback.value = url;
    fallback.setAttribute('readonly', '');
    fallback.style.position = 'fixed';
    fallback.style.opacity = '0';
    document.body.append(fallback);
    fallback.select();
    const copied = document.execCommand('copy');
    fallback.remove();
    productDemoLinkFeedback.textContent = copied
      ? 'Ссылка скопирована в буфер обмена. Файл всё ещё является демонстрационной заглушкой.'
      : 'Ссылка показана выше. Скопируйте её вручную или откройте файл по ссылке.';
  }
}

document.querySelector('#product-demo-get-link')?.addEventListener('click', async () => {
  if (productDemoLinkResult) productDemoLinkResult.hidden = false;
  await copyProductFileLink();
});
document.querySelector('#product-demo-copy-link')?.addEventListener('click', copyProductFileLink);

const requestForm = document.querySelector('#request-form');
requestForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  await shareOrCopyMessage(buildRequestMessage());
});

// Small-screen navigation stays keyboard and touch friendly.
const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('#site-nav');
function closeMobileMenu() {
  if (!menuToggle || !siteNav) return;
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
  siteNav.classList.remove('is-open');
}
menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Открыть меню' : 'Закрыть меню');
  siteNav?.classList.toggle('is-open', !isOpen);
});
siteNav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMobileMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMobileMenu();
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    if (siteNav?.classList.contains('is-open')) closeMobileMenu();
  });
});

initDateField();
updateRequestFields();
updateCity('bryansk');
