// Atlas Visual do Técnico em Eletrônica — Interatividade & Canvas

document.addEventListener('DOMContentLoaded', () => {
  // 0. Barra de Escassez — Contador regressivo sincronizado com Brasília (America/Sao_Paulo)
  function updateBrasiliaCountdown() {
    const timerEl = document.getElementById('brasilia-countdown');
    if (!timerEl) return;

    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const timeMap = {};
    for (const part of parts) {
      timeMap[part.type] = part.value;
    }

    const hours = parseInt(timeMap.hour, 10) % 24;
    const minutes = parseInt(timeMap.minute, 10);
    const seconds = parseInt(timeMap.second, 10);

    const elapsedSeconds = hours * 3600 + minutes * 60 + seconds;
    const remaining = (86399 - elapsedSeconds + 86400) % 86400;

    const remH = String(Math.floor(remaining / 3600)).padStart(2, '0');
    const remM = String(Math.floor((remaining % 3600) / 60)).padStart(2, '0');
    const remS = String(remaining % 60).padStart(2, '0');

    timerEl.textContent = `${remH}:${remM}:${remS}`;
  }

  updateBrasiliaCountdown();
  setInterval(updateBrasiliaCountdown, 1000);

  // 1. Remoção de fundo preto conectado às bordas via Flood-Fill em <canvas> oculto
  function removeBlackBackground(imgEl) {
    if (!imgEl || imgEl.dataset.bgProcessed === 'true') return;

    const processImage = () => {
      if (imgEl.dataset.bgProcessed === 'true') return;
      const w = imgEl.naturalWidth;
      const h = imgEl.naturalHeight;
      if (!w || !h) return;

      try {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(imgEl, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const total = w * h;

        const visited = new Uint8Array(total);
        const cleared = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isDarkBorderPixel = (idx) => {
          const p = idx * 4;
          return data[p] < 22 && data[p + 1] < 22 && data[p + 2] < 22;
        };

        const enqueueIfDark = (x, y) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          visited[idx] = 1;
          if (isDarkBorderPixel(idx)) {
            queue[tail++] = idx;
          }
        };

        // Semente pelas 4 bordas externas da imagem para preservar o preto interno do caderno/celular
        for (let x = 0; x < w; x++) {
          enqueueIfDark(x, 0);
          enqueueIfDark(x, h - 1);
        }
        for (let y = 1; y < h - 1; y++) {
          enqueueIfDark(0, y);
          enqueueIfDark(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          cleared[idx] = 1;
          data[idx * 4 + 3] = 0;

          const x = idx % w;
          const y = (idx - x) / w;

          if (x > 0) enqueueIfDark(x - 1, y);
          if (x < w - 1) enqueueIfDark(x + 1, y);
          if (y > 0) enqueueIfDark(x, y - 1);
          if (y < h - 1) enqueueIfDark(x, y + 1);
        }

        // Suavização leve na borda de transição para evitar serrilhado escuro
        for (let i = 0; i < tail; i++) {
          const idx = queue[i];
          const x = idx % w;
          const y = (idx - x) / w;
          const neighbors = [
            x > 0 ? idx - 1 : -1,
            x < w - 1 ? idx + 1 : -1,
            y > 0 ? idx - w : -1,
            y < h - 1 ? idx + w : -1,
          ];
          for (const nIdx of neighbors) {
            if (nIdx < 0 || cleared[nIdx]) continue;
            const p = nIdx * 4;
            const maxVal = Math.max(data[p], data[p + 1], data[p + 2]);
            if (maxVal < 46) {
              data[p + 3] = Math.round(((maxVal - 18) / 28) * 255);
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        imgEl.dataset.bgProcessed = 'true';
        imgEl.classList.remove('is-blend-fallback');
        imgEl.src = canvas.toDataURL('image/png');
      } catch (err) {
        // Fallback automático caso o navegador abra via file:// com restrição CORS de canvas
        imgEl.classList.add('is-blend-fallback');
      }
    };

    if (imgEl.complete && imgEl.naturalWidth > 0) {
      processImage();
    } else {
      imgEl.addEventListener('load', processImage, { once: true });
    }
  }

  const mockupImg = document.getElementById('hero-mockup-img');
  removeBlackBackground(mockupImg);

  // 2. Tabs de Preview Interativo das Fichas Visuais
  const tabButtons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.preview-panel');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;

      tabButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      panels.forEach((panel) => {
        const match = panel.dataset.panel === target;
        panel.classList.toggle('is-active', match);
        panel.hidden = !match;
      });
    });
  });

  // 3. Acordeão do FAQ (7 perguntas)
  const faqQuestions = document.querySelectorAll('.faq-question');

  faqQuestions.forEach((question) => {
    question.addEventListener('click', () => {
      const item = question.closest('.faq-item');
      const answer = item.querySelector('.faq-answer');
      const isOpen = item.classList.contains('is-open');

      document.querySelectorAll('.faq-item').forEach((other) => {
        if (other !== item) {
          other.classList.remove('is-open');
          other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
          other.querySelector('.faq-answer').hidden = true;
        }
      });

      item.classList.toggle('is-open', !isOpen);
      question.setAttribute('aria-expanded', String(!isOpen));
      answer.hidden = isOpen;
    });
  });

  // 4. Novo Popup de Recall / Saída (Plano Básico + Exit Intent Desktop/Mobile)
  const btnPlanoBasico = document.getElementById('btn-plano-basico');
  const recallModal = document.getElementById('recall-modal');
  const recallClose = document.getElementById('recall-close');
  const recallDeclineLink = document.getElementById('recall-decline-link');
  const recallCountdownEl = document.getElementById('recall-countdown');

  const EXIT_SESSION_KEY = 'atlas_exit_intent_shown';
  let openedFromBasicPlan = false;
  let recallCountdownTimer = null;
  let hasShownExitPopup = false;

  try {
    hasShownExitPopup = sessionStorage.getItem(EXIT_SESSION_KEY) === '1';
  } catch (e) {
    hasShownExitPopup = false;
  }

  function formatMmSs(totalSeconds) {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const secs = String(totalSeconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function stopRecallCountdown() {
    if (recallCountdownTimer) {
      clearInterval(recallCountdownTimer);
      recallCountdownTimer = null;
    }
  }

  function startRecallCountdown() {
    stopRecallCountdown();
    let remainingSeconds = 359; // 05:59
    if (recallCountdownEl) {
      recallCountdownEl.textContent = formatMmSs(remainingSeconds);
    }

    recallCountdownTimer = setInterval(() => {
      if (remainingSeconds > 0) {
        remainingSeconds -= 1;
        if (recallCountdownEl) {
          recallCountdownEl.textContent = formatMmSs(remainingSeconds);
        }
      } else {
        stopRecallCountdown();
      }
    }, 1000);
  }

  function openModal(modalEl) {
    if (!modalEl) return;
    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.hidden = true;
    document.body.style.overflow = '';
    if (modalEl === recallModal) {
      stopRecallCountdown();
    }
  }

  function openRecallModal(fromBasicPlan) {
    if (!recallModal) return;
    openedFromBasicPlan = Boolean(fromBasicPlan);
    openModal(recallModal);
    startRecallCountdown();
  }

  if (btnPlanoBasico) {
    btnPlanoBasico.addEventListener('click', (event) => {
      event.preventDefault();
      openRecallModal(true);
    });
  }

  if (recallClose) {
    recallClose.addEventListener('click', () => closeModal(recallModal));
  }

  if (recallDeclineLink) {
    recallDeclineLink.addEventListener('click', (event) => {
      if (!openedFromBasicPlan) {
        event.preventDefault();
        closeModal(recallModal);
      }
    });
  }

  if (recallModal) {
    recallModal.addEventListener('click', (event) => {
      if (event.target === recallModal) {
        closeModal(recallModal);
      }
    });
  }

  // Exit Intent: Desktop (mouse saindo pelo topo) + Mobile (voltar / 35s inatividade), 1x por sessão
  const isMobileExitEnv = () =>
    window.innerWidth < 900 || window.matchMedia('(pointer: coarse)').matches;

  let mobileInactivityTimer = null;

  function markExitShown() {
    hasShownExitPopup = true;
    if (mobileInactivityTimer) {
      clearTimeout(mobileInactivityTimer);
      mobileInactivityTimer = null;
    }
    try {
      sessionStorage.setItem(EXIT_SESSION_KEY, '1');
    } catch (e) {
      // ignora restrição de storage
    }
  }

  function triggerExitIntent() {
    if (hasShownExitPopup) return;
    if (!recallModal || !recallModal.hidden) return;
    if (legalModal && !legalModal.hidden) return;
    const lightbox = document.getElementById('proof-lightbox');
    if (lightbox && !lightbox.hidden) return;

    markExitShown();
    openRecallModal(false);
  }

  document.addEventListener('mouseout', (event) => {
    if (!event.relatedTarget && !event.toElement && event.clientY <= 0) {
      triggerExitIntent();
    }
  });

  function resetMobileInactivityTimer() {
    if (hasShownExitPopup || !isMobileExitEnv()) return;
    if (mobileInactivityTimer) {
      clearTimeout(mobileInactivityTimer);
    }
    mobileInactivityTimer = setTimeout(() => {
      triggerExitIntent();
    }, 35000);
  }

  if (!hasShownExitPopup) {
    if (isMobileExitEnv()) {
      resetMobileInactivityTimer();
      try {
        if (!window.history.state || !window.history.state.atlasExitGuard) {
          window.history.pushState({ atlasExitGuard: true }, '', window.location.href);
        }
      } catch (e) {
        // ignora erro de history API
      }
    }

    ['touchstart', 'scroll', 'click', 'keydown'].forEach((evtName) => {
      window.addEventListener(evtName, resetMobileInactivityTimer, { passive: true });
    });

    window.addEventListener('popstate', () => {
      if (!hasShownExitPopup && isMobileExitEnv()) {
        triggerExitIntent();
      }
    });
  }

  // 5. Repasse dinâmico de UTMs e fbclid nos links da Cakto sem encodar {{...}}
  function syncTrackingParamsOnCheckoutLinks() {
    if (!window.location.search) return;

    const incoming = new URLSearchParams(window.location.search);
    const incomingEntries = [];
    incoming.forEach((value, key) => {
      if (value && value.trim() !== '') {
        incomingEntries.push([key, value]);
      }
    });

    if (incomingEntries.length === 0) return;

    const checkoutLinks = document.querySelectorAll('a[href*="pay.cakto.com.br"]');

    checkoutLinks.forEach((link) => {
      const rawHref = link.getAttribute('href');
      if (!rawHref) return;

      const qIndex = rawHref.indexOf('?');
      const baseUrl = qIndex === -1 ? rawHref : rawHref.slice(0, qIndex);
      const existingQuery = qIndex === -1 ? '' : rawHref.slice(qIndex + 1);

      const paramPairs = [];
      const keyIndexMap = new Map();

      if (existingQuery) {
        existingQuery.split('&').forEach((segment) => {
          if (!segment) return;
          const eqIdx = segment.indexOf('=');
          const k = eqIdx === -1 ? segment : segment.slice(0, eqIdx);
          const v = eqIdx === -1 ? '' : segment.slice(eqIdx + 1);
          keyIndexMap.set(k, paramPairs.length);
          paramPairs.push([k, v]);
        });
      }

      incomingEntries.forEach(([key, val]) => {
        const formattedVal = val.includes('{{') ? val : encodeURIComponent(val);
        if (keyIndexMap.has(key)) {
          paramPairs[keyIndexMap.get(key)][1] = formattedVal;
        } else {
          keyIndexMap.set(key, paramPairs.length);
          paramPairs.push([key, formattedVal]);
        }
      });

      const finalQuery = paramPairs.map(([k, v]) => `${k}=${v}`).join('&');
      link.setAttribute('href', finalQuery ? `${baseUrl}?${finalQuery}` : baseUrl);
    });
  }

  syncTrackingParamsOnCheckoutLinks();

  // 6. Modal Discreto para Termos de Uso e Políticas de Privacidade
  const legalModal = document.getElementById('legal-modal');
  const legalClose = document.getElementById('legal-close');
  const legalTitle = document.getElementById('legal-title');
  const legalBody = document.getElementById('legal-body');

  const LEGAL_CONTENT = {
    termos: {
      title: 'Termos de Uso',
      body: 'O Atlas Visual do Técnico em Eletrônica é um produto digital licenciado para uso individual de consulta e estudo. A reprodução, revenda ou distribuição não autorizada dos arquivos é proibida. Você conta com garantia incondicional de 7 dias corridos após a compra.',
    },
    privacidade: {
      title: 'Políticas de Privacidade',
      body: 'Seus dados de contato (nome, e-mail e WhatsApp) informados no checkout são utilizados exclusivamente para liberação do acesso digital, envio das atualizações e atendimento de suporte ou garantia, em conformidade com a LGPD.',
    },
  };

  document.querySelectorAll('[data-legal]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const key = link.dataset.legal;
      const info = LEGAL_CONTENT[key];
      if (!info) return;
      legalTitle.textContent = info.title;
      legalBody.textContent = info.body;
      openModal(legalModal);
    });
  });

  if (legalClose) {
    legalClose.addEventListener('click', () => closeModal(legalModal));
  }

  if (legalModal) {
    legalModal.addEventListener('click', (event) => {
      if (event.target === legalModal) {
        closeModal(legalModal);
      }
    });
  }

  // 7. Carrossel Contínuo de Depoimentos via requestAnimationFrame (2.5px/frame) + Lightbox
  const proofCarousel = document.getElementById('proof-carousel');
  const proofViewport = document.getElementById('proof-viewport');
  const proofTrack = document.getElementById('proof-track');
  const proofPrev = document.getElementById('proof-prev');
  const proofNext = document.getElementById('proof-next');
  const proofDotsWrap = document.getElementById('proof-dots');
  const proofLightbox = document.getElementById('proof-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  if (proofCarousel && proofViewport && proofTrack) {
    const originalSlides = Array.from(proofTrack.querySelectorAll('.proof-slide'));
    const originalCount = originalSlides.length;
    const SPEED_PX_PER_FRAME = 2.5;

    // Clona os cards para formar loop infinito contínuo sem buracos
    originalSlides.forEach((slide) => {
      const clone = slide.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      proofTrack.appendChild(clone);
    });

    // Garante que nenhuma regra de scroll suave ou transition CSS trave a esteira JS
    proofViewport.style.scrollBehavior = 'auto';
    proofTrack.style.transition = 'none';

    let offset = 0;
    let loopWidth = 0;
    let slideStep = 310;
    let activeDotIndex = 0;
    let isPaused = false;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartOffset = 0;
    let didSwipe = false;

    function measureDimensions() {
      const firstSlide = proofTrack.children[0];
      const firstClone = proofTrack.children[originalCount];
      if (firstClone && firstClone.offsetLeft > 0) {
        loopWidth = firstClone.offsetLeft;
      } else {
        loopWidth = proofTrack.scrollWidth / 2;
      }
      slideStep = firstSlide ? firstSlide.getBoundingClientRect().width : 310;
    }

    function renderDots() {
      if (!proofDotsWrap) return;
      proofDotsWrap.innerHTML = '';

      for (let i = 0; i < originalCount; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'proof-dot' + (i === activeDotIndex ? ' is-active' : '');
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-selected', String(i === activeDotIndex));
        dot.setAttribute('aria-label', `Ver depoimento ${i + 1}`);
        dot.addEventListener('click', () => {
          measureDimensions();
          offset = (i * slideStep) % (loopWidth || 1);
          applyPosition();
        });
        proofDotsWrap.appendChild(dot);
      }
    }

    function syncActiveDot() {
      if (!proofDotsWrap || !loopWidth || !slideStep) return;
      const normalized = ((offset % loopWidth) + loopWidth) % loopWidth;
      const nextIndex = Math.floor(normalized / slideStep) % originalCount;
      if (nextIndex === activeDotIndex) return;

      activeDotIndex = nextIndex;
      const dots = proofDotsWrap.querySelectorAll('.proof-dot');
      dots.forEach((dot, idx) => {
        const active = idx === activeDotIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
    }

    function applyPosition() {
      if (loopWidth > 0) {
        offset = ((offset % loopWidth) + loopWidth) % loopWidth;
      }
      proofTrack.style.transform = `translate3d(-${offset}px, 0, 0)`;
      syncActiveDot();
    }

    function animateMarquee() {
      if (!loopWidth) {
        measureDimensions();
      }
      if (!isPaused && loopWidth > 0) {
        offset += SPEED_PX_PER_FRAME;
        applyPosition();
      }
      window.requestAnimationFrame(animateMarquee);
    }

    if (proofPrev) {
      proofPrev.addEventListener('click', () => {
        measureDimensions();
        offset -= slideStep;
        applyPosition();
      });
    }

    if (proofNext) {
      proofNext.addEventListener('click', () => {
        measureDimensions();
        offset += slideStep;
        applyPosition();
      });
    }

    // Pausa APENAS enquanto mouse está em cima ou dedo está pressionado na tela
    proofViewport.addEventListener('mouseenter', () => {
      isPaused = true;
    });
    proofViewport.addEventListener('mouseleave', () => {
      if (!proofLightbox || proofLightbox.hidden) {
        isPaused = false;
      }
    });

    proofViewport.addEventListener(
      'touchstart',
      (e) => {
        isPaused = true;
        didSwipe = false;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchStartOffset = offset;
      },
      { passive: true }
    );

    proofViewport.addEventListener(
      'touchmove',
      (e) => {
        const dx = touchStartX - e.touches[0].clientX;
        const dy = Math.abs(e.touches[0].clientY - touchStartY);
        if (Math.abs(dx) > 8 && Math.abs(dx) > dy) {
          didSwipe = true;
          offset = touchStartOffset + dx;
          applyPosition();
        }
      },
      { passive: true }
    );

    proofViewport.addEventListener(
      'touchend',
      () => {
        if (!proofLightbox || proofLightbox.hidden) {
          isPaused = false;
        }
      },
      { passive: true }
    );

    proofViewport.addEventListener('touchcancel', () => {
      if (!proofLightbox || proofLightbox.hidden) {
        isPaused = false;
      }
    });

    // Lightbox com delegação para funcionar nos cards originais e nos clonados
    proofTrack.addEventListener('click', (event) => {
      const card = event.target.closest('.proof-card');
      if (!card) return;
      if (didSwipe) {
        didSwipe = false;
        event.preventDefault();
        return;
      }
      const src = card.dataset.lightboxSrc;
      const alt = card.dataset.lightboxAlt || 'Depoimento ampliado';
      if (!src || !proofLightbox || !lightboxImg) return;
      lightboxImg.src = src;
      lightboxImg.alt = alt;
      isPaused = true;
      openModal(proofLightbox);
    });

    const closeProofLightbox = () => {
      closeModal(proofLightbox);
      isPaused = false;
    };

    if (lightboxClose) {
      lightboxClose.addEventListener('click', closeProofLightbox);
    }

    if (proofLightbox) {
      proofLightbox.addEventListener('click', (event) => {
        if (event.target === proofLightbox) {
          closeProofLightbox();
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && proofLightbox && !proofLightbox.hidden) {
        closeProofLightbox();
      }
    });

    window.addEventListener('resize', () => {
      measureDimensions();
      applyPosition();
    });

    renderDots();
    measureDimensions();
    applyPosition();
    window.requestAnimationFrame(animateMarquee);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (recallModal && !recallModal.hidden) closeModal(recallModal);
      if (legalModal && !legalModal.hidden) closeModal(legalModal);
    }
  });
});
