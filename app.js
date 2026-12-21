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
const courseServiceSelect = document.querySelector('#course-service');
const courseDurationSelect = document.querySelector('#course-duration');
const courseDurationLabel = document.querySelector('label[for="course-duration"]');
const requestCitySelect = document.querySelector('#request-city');
const requestServiceSelect = document.querySelector('#request-service');
const requestDurationSelect = document.querySelector('#request-duration');
const requestCourseSelect = document.querySelector('#request-course');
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

function updateCourseDuration() {
  if (!courseServiceSelect || !courseDurationSelect) return;
  const service = courseServiceSelect.value;
  const previous = courseDurationSelect.value;
  fillDurationSelect(courseDurationSelect, service, previous);
  if (courseDurationLabel) {
    courseDurationLabel.textContent = service === 'combined' ? 'Длительность' : 'Длительность сеанса';
  }
  const hint = document.querySelector('#course-control-note');
  if (hint) {
    if (selectedCity === 'bryansk') {
      hint.textContent = 'В Брянске абонементов нет. Выберите разовые занятия по прайсу выше.';
    } else if (service === 'combined') {
      hint.textContent = 'Абонементы действуют в Москве. Комбинированный формат и длительность согласуем отдельно.';
    } else {
      hint.textContent = 'Абонементы доступны в Москве. Скидка зависит от количества сеансов.';
    }
  }
  updateCoursePrices();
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
  if (note) {
    note.textContent = selectedCity === 'moscow'
      ? 'В Москве доступны абонементы: 3 сеанса — скидка 10%, 6 — 15%, 9 — 20%. Запись — минимум за один день.'
      : 'В Брянске абонементов нет. Запись — минимум за один день.';
  }

  document.querySelectorAll('[data-city-card]').forEach((card) => {
    card.classList.toggle('is-selected', card.dataset.cityCard === selectedCity);
  });

  const bookingAddress = document.querySelector('[data-booking-address]');
  const bookingMap = document.querySelector('[data-booking-map]');
  if (bookingAddress) bookingAddress.textContent = city.address;
  if (bookingMap) bookingMap.href = city.map;
}

function updateCoursePrices() {
  const city = priceBook[selectedCity];
  const service = courseServiceSelect?.value || 'massage';
  const duration = courseDurationSelect?.value || '30';
  const isMoscow = selectedCity === 'moscow';

  document.querySelectorAll('.course-card').forEach((card) => {
    const sessionCount = Number(card.dataset.courseCount);
    const discount = Number(card.dataset.discount);
    const price = card.querySelector('[data-course-price]');
    const label = card.querySelector('.course-value-label');
    const note = card.querySelector('[data-course-note]');
    const stamp = card.querySelector('.course-stamp');
    const button = card.querySelector('[data-course-request]');

    card.classList.toggle('is-unavailable', !isMoscow);
    if (!isMoscow) {
      if (stamp) {
        stamp.textContent = 'Москва';
        stamp.setAttribute('aria-label', `Скидка ${discount}% доступна только в Москве`);
      }
      if (label) label.textContent = 'Условия в Брянске';
      if (price) price.textContent = 'Абонементов нет';
      if (note) note.textContent = 'Можно выбрать разовые занятия по прайсу';
      if (button) button.innerHTML = 'Выбрать формат <span aria-hidden="true">↗</span>';
      return;
    }

    const basePrice = service === 'combined'
      ? city.rates.combined
      : city.rates[service][Number(duration)];
    const courseTotal = Math.round(basePrice * sessionCount * (100 - discount) / 100);
    const sessionWord = sessionCount === 3 ? 'сеанса' : 'сеансов';
    const prefix = service === 'combined' ? 'от ' : '';
    if (stamp) {
      stamp.textContent = `−${discount}%`;
      stamp.setAttribute('aria-label', `Скидка ${discount}%`);
    }
    if (label) label.textContent = 'Стоимость в Москве';
    if (price) price.textContent = `${prefix}${formatPrice(courseTotal)}`;
    if (note) {
      note.textContent = service === 'combined'
        ? `${sessionCount} ${sessionWord} · ориентир с учётом скидки`
        : `${sessionCount} ${sessionWord} · скидка ${discount}% уже учтена`;
    }
    if (button) button.innerHTML = 'Демо-покупка <span aria-hidden="true">↗</span>';
  });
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
  updateCourseDuration();
  updateRequestCourseOptions();
}

function updateRequestCourseOptions() {
  if (!requestCourseSelect) return;
  const service = requestServiceSelect?.value || 'massage';
  const canChooseCourse = selectedCity === 'moscow' && ['massage', 'fitness', 'combined'].includes(service);
  [...requestCourseSelect.options].forEach((option) => {
    option.disabled = option.value !== 'single' && !canChooseCourse;
  });
  if (!canChooseCourse && requestCourseSelect.value !== 'single') {
    requestCourseSelect.value = 'single';
  }
}

function updateRequestFields() {
  if (!requestServiceSelect || !requestDurationSelect) return;
  const service = requestServiceSelect.value;
  fillDurationSelect(requestDurationSelect, service, requestDurationSelect.value);
  const isGoodsInquiry = service === 'goods';
  if (requestDetailsRow) requestDetailsRow.hidden = isGoodsInquiry;
  const requestDateField = document.querySelector('.request-date-field');
  if (requestDateField) requestDateField.hidden = isGoodsInquiry;
  if (isGoodsInquiry && requestCourseSelect) requestCourseSelect.value = 'single';
  updateRequestCourseOptions();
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
  const courseValue = requestCourseSelect?.value || 'single';
  const duration = requestDurationSelect?.value;
  const isMoscow = requestCitySelect?.value === 'moscow';

  if (service === 'goods') {
    return `Здравствуйте, Максим.${name ? ` Меня зовут ${name}.` : ''} Хочу уточнить, какие товары или средства для домашнего восстановления вы рекомендуете. Подскажите, пожалуйста.`;
  }

  const serviceName = serviceNames[service] || serviceNames.massage;
  const durationText = duration === 'agreed' ? 'согласуем длительность заранее' : `до ${duration} минут`;
  const courseLabels = {
    'course-1': 'Курс 1 — 3 сеанса',
    'course-2': 'Курс 2 — 6 сеансов',
    'course-3': 'Курс 3 — 9 сеансов',
  };
  const selectedCourse = isMoscow ? courseLabels[courseValue] : '';
  const dateText = dateValue
    ? ` Предпочтительная дата — ${new Date(`${dateValue}T00:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}.`
    : '';
  const clientName = name ? ` Меня зовут ${name}.` : '';
  const courseText = selectedCourse ? ` Интересует ${selectedCourse.toLowerCase()}.` : '';
  const durationLine = service === 'combined' ? '' : `, длительность — ${durationText}`;

  return `Здравствуйте, Максим.${clientName} Хочу записаться в ${city.cityName} на ${serviceName}${durationLine}.${courseText}${dateText} Подскажите, пожалуйста, свободное время.`;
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

// City controls keep the price table, course calculations and request form in sync.
cityChoiceButtons.forEach((button) => {
  button.addEventListener('click', () => updateCity(button.dataset.cityChoice));
});
requestCitySelect?.addEventListener('change', () => updateCity(requestCitySelect.value, false));
courseServiceSelect?.addEventListener('change', updateCourseDuration);
courseDurationSelect?.addEventListener('change', updateCoursePrices);
requestServiceSelect?.addEventListener('change', updateRequestFields);
requestCourseSelect?.addEventListener('change', () => {
  if (selectedCity !== 'moscow' && requestCourseSelect.value !== 'single') {
    requestCourseSelect.value = 'single';
  }
});

// Moscow course cards open a payment-free purchase demonstration.
const courseDemoDialog = document.querySelector('#course-demo-dialog');
const courseDemoSummary = document.querySelector('#course-demo-summary');
const courseDemoStart = document.querySelector('#course-demo-start');
const courseDemoDelivery = document.querySelector('#course-demo-delivery');
const courseDemoLinkResult = document.querySelector('#course-demo-link-result');
const courseDemoFileLink = document.querySelector('#course-demo-file-link');
const courseDemoLinkFeedback = document.querySelector('#course-demo-link-feedback');

function resetCourseDemo() {
  if (courseDemoStart) courseDemoStart.hidden = false;
  if (courseDemoDelivery) courseDemoDelivery.hidden = true;
  if (courseDemoLinkResult) courseDemoLinkResult.hidden = true;
  if (courseDemoLinkFeedback) courseDemoLinkFeedback.textContent = 'Файл является демонстрационной заглушкой и не содержит программы курса.';
}

document.querySelectorAll('[data-course-request]').forEach((button) => {
  button.addEventListener('click', () => {
    const card = button.closest('.course-card');
    if (!card) return;
    const isMoscow = selectedCity === 'moscow';
    const service = courseServiceSelect?.value || 'massage';
    const duration = courseDurationSelect?.value || '30';
    const sessionCount = Number(card.dataset.courseCount);

    if (isMoscow && courseDemoDialog && typeof courseDemoDialog.showModal === 'function') {
      const courseWord = sessionCount === 3 ? 'сеанса' : 'сеансов';
      const serviceLabel = courseServiceSelect?.selectedOptions[0]?.textContent.trim().toLowerCase() || 'массаж';
      const durationLabel = service === 'combined'
        ? 'длительность по согласованию'
        : (courseDurationSelect?.selectedOptions[0]?.textContent.trim().toLowerCase() || `до ${duration} минут`);
      const priceLabel = card.querySelector('[data-course-price]')?.textContent.trim() || '';
      if (courseDemoSummary) {
        courseDemoSummary.textContent = `Курс: ${sessionCount} ${courseWord} · Москва · ${serviceLabel} · ${durationLabel} · ${priceLabel}`;
      }
      resetCourseDemo();
      courseDemoDialog.showModal();
      return;
    }

    // In Bryansk courses are not sold; keep the booking shortcut for a single session.
    if (!requestCourseSelect || !requestCitySelect || !requestServiceSelect || !requestDurationSelect) return;
    requestCitySelect.value = selectedCity;
    requestServiceSelect.value = service;
    updateRequestFields();
    requestCourseSelect.value = 'single';
    if (service !== 'combined') requestDurationSelect.value = duration;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('#booking')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  });
});

document.querySelector('#course-demo-simulate')?.addEventListener('click', () => {
  if (courseDemoStart) courseDemoStart.hidden = true;
  if (courseDemoDelivery) courseDemoDelivery.hidden = false;
});

document.querySelectorAll('[data-course-demo-close]').forEach((button) => {
  button.addEventListener('click', () => courseDemoDialog?.close());
});
courseDemoDialog?.addEventListener('click', (event) => {
  if (event.target === courseDemoDialog) courseDemoDialog.close();
});

async function copyDemoCourseLink() {
  if (!courseDemoFileLink || !courseDemoLinkFeedback) return;
  const url = new URL(courseDemoFileLink.getAttribute('href'), document.baseURI).href;
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
    await navigator.clipboard.writeText(url);
    courseDemoLinkFeedback.textContent = 'Ссылка показана и скопирована в буфер обмена.';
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
    courseDemoLinkFeedback.textContent = copied
      ? 'Ссылка показана и скопирована в буфер обмена.'
      : 'Ссылка показана выше. Скопируйте её вручную или откройте файл по этой ссылке.';
  }
}

document.querySelector('#course-demo-get-link')?.addEventListener('click', async () => {
  if (courseDemoLinkResult) courseDemoLinkResult.hidden = false;
  await copyDemoCourseLink();
});
document.querySelector('#course-demo-copy-link')?.addEventListener('click', copyDemoCourseLink);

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
