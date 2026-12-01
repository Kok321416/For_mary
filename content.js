(function () {
  'use strict';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setTelegramLinks(url) {
    document.querySelectorAll('[data-telegram-link]').forEach(function (el) {
      el.setAttribute('href', url);
    });
  }

  function render(data) {
    if (data.meta && data.meta.title) {
      document.title = data.meta.title;
    }
    if (data.meta && data.meta.footer) {
      var footer = document.querySelector('[data-bind="footer"]');
      if (footer) footer.textContent = data.meta.footer;
    }

    var contacts = data.contacts || {};
    var tg = contacts.telegram || 'https://t.me/mari_january';
    setTelegramLinks(tg);

    var mail = document.querySelector('[data-bind="email"]');
    if (mail && contacts.email) {
      mail.setAttribute('href', 'mailto:' + contacts.email);
    }
    var phone = document.querySelector('[data-bind="phone"]');
    if (phone && contacts.phone) {
      phone.setAttribute('href', 'tel:' + contacts.phone.replace(/\s/g, ''));
    }

    var hero = data.hero || {};
    setText('hero.name', hero.name);
    setText('hero.tagline', hero.tagline);
    setText('hero.cta', hero.cta);
    setImg('hero.image', hero.image);

    var need = data.need || {};
    setText('need.title', need.title);
    setText('need.note', need.note);
    var needList = document.querySelector('[data-list="need.items"]');
    if (needList && need.items) {
      needList.innerHTML = need.items.map(function (item) {
        return '<li>' + escapeHtml(item) + '</li>';
      }).join('');
    }

    var results = data.results || {};
    setText('results.title', results.title);
    var resultsGrid = document.querySelector('[data-list="results.items"]');
    if (resultsGrid && results.items) {
      resultsGrid.innerHTML = results.items.map(function (item) {
        return '<div class="card card-interactive">' + escapeHtml(item) + '</div>';
      }).join('');
    }

    var education = data.education || {};
    setText('education.title', education.title);
    setText('education.diplomas_title', education.diplomas_title);
    var compList = document.querySelector('[data-list="education.items"]');
    if (compList && education.items) {
      compList.innerHTML = education.items.map(function (item) {
        return '<div class="competency"><strong>' + escapeHtml(item.label) + '</strong> — ' + escapeHtml(item.text) + '</div>';
      }).join('');
    }
    var diplomas = document.querySelector('[data-list="education.diplomas"]');
    if (diplomas && education.diplomas) {
      diplomas.innerHTML = education.diplomas.map(function (doc) {
        var images = (doc.images && doc.images.length)
          ? doc.images.map(normalizeImagePath).filter(Boolean)
          : (doc.image ? [normalizeImagePath(doc.image)] : []);
        if (!images.length) return '';
        var preview = images[0];
        var attrs = images.length > 1
          ? 'data-images=\'' + JSON.stringify(images).replace(/'/g, '&#39;') + '\''
          : 'data-src="' + escapeHtml(preview) + '"';
        return (
          '<div class="diploma-item js-lightbox" ' + attrs + ' data-alt="' + escapeHtml(doc.alt || '') + '">' +
            '<img src="' + escapeHtml(preview) + '" alt="' + escapeHtml(doc.alt || '') + '" loading="lazy" onerror="this.style.display=\'none\'">' +
            '<span class="diploma-hint">' + escapeHtml(doc.hint || 'Нажмите для увеличения') + '</span>' +
          '</div>'
        );
      }).join('');
    }

    var price = data.price || {};
    setText('price.title', price.title);
    setText('price.cta', price.cta);
    var priceCards = document.querySelector('[data-list="price.cards"]');
    if (priceCards && price.cards) {
      priceCards.innerHTML = price.cards.map(function (card) {
        return (
          '<div class="price-card">' +
            '<h3>' + escapeHtml(card.title) + '</h3>' +
            '<p class="price-value">' + escapeHtml(card.value) + ' <span>' + escapeHtml(card.duration || '') + '</span></p>' +
            '<p>' + escapeHtml(card.description) + '</p>' +
          '</div>'
        );
      }).join('');
    }

    var about = data.about || {};
    setText('about.title', about.title);
    setText('about.approach_title', about.approach_title);
    setText('about.atmosphere_title', about.atmosphere_title);
    setText('about.superpowers_title', about.superpowers_title);
    setText('about.about_me_title', about.about_me_title);
    setText('about.about_me_bonus', about.about_me_bonus);
    setText('about.about_me_intro', about.about_me_intro);
    setImg('about.superpowers_image', about.superpowers_image);

    var approachText = document.querySelector('[data-list="about.approach_paragraphs"]');
    if (approachText && about.approach_paragraphs) {
      approachText.innerHTML = about.approach_paragraphs.map(function (p) {
        return '<p class="approach-p">' + p + '</p>';
      }).join('');
    }
    var atmLead = document.querySelector('[data-bind="about.atmosphere_lead"]');
    if (atmLead && about.atmosphere_lead) atmLead.innerHTML = about.atmosphere_lead;
    var atmText = document.querySelector('[data-list="about.atmosphere_paragraphs"]');
    if (atmText && about.atmosphere_paragraphs) {
      atmText.innerHTML = about.atmosphere_paragraphs.map(function (p) {
        return '<p class="atmosphere-p">' + p + '</p>';
      }).join('');
    }
    var superpowers = document.querySelector('[data-list="about.superpowers"]');
    if (superpowers && about.superpowers) {
      superpowers.innerHTML = about.superpowers.map(function (sp) {
        return (
          '<div class="superpower">' +
            '<h4 class="superpower-title">' + escapeHtml(sp.title) + '</h4>' +
            '<p class="superpower-text">' + escapeHtml(sp.text) + '</p>' +
          '</div>'
        );
      }).join('');
    }
    var aboutMe = document.querySelector('[data-list="about.about_me_paragraphs"]');
    if (aboutMe && about.about_me_paragraphs) {
      aboutMe.innerHTML = about.about_me_paragraphs.map(function (p) {
        return '<p>' + p + '</p>';
      }).join('');
    }

    var welcome = data.welcome || {};
    var welcomeText = document.querySelector('[data-bind="welcome.text"]');
    if (welcomeText && welcome.text) {
      welcomeText.innerHTML = escapeHtml(welcome.text).replace(/\n/g, '<br>');
    }
    renderImages('[data-list="welcome.images"]', welcome.images);

    var therapy = data.therapy || {};
    setText('therapy.title', therapy.title);
    renderImages('[data-list="therapy.images"]', therapy.images);

    var faq = data.faq || {};
    setText('faq.title', faq.title);
    var faqList = document.querySelector('[data-list="faq.items"]');
    if (faqList && faq.items) {
      faqList.innerHTML = faq.items.map(function (item) {
        return (
          '<div class="faq-item js-faq-toggle">' +
            '<button class="faq-question" type="button">' + escapeHtml(item.question) + '</button>' +
            '<div class="faq-answer">' + escapeHtml(item.answer) + '</div>' +
          '</div>'
        );
      }).join('');
    }

    var cta = data.cta || {};
    setText('cta.text', cta.text);
    setText('cta.button', cta.button);

    var contactsSection = data.contacts_section || {};
    setText('contacts_section.title', contactsSection.title);

    var popup = data.popup || {};
    setText('popup.title', popup.title);
    setText('popup.text', popup.text);

    document.dispatchEvent(new CustomEvent('content:ready'));
  }

  function setText(key, value) {
    if (value == null) return;
    document.querySelectorAll('[data-bind="' + key + '"]').forEach(function (el) {
      el.textContent = value;
    });
  }

  function setImg(key, src) {
    src = normalizeImagePath(src);
    if (!src) return;
    document.querySelectorAll('[data-bind="' + key + '"]').forEach(function (el) {
      el.setAttribute('src', src);
    });
    if (key === 'hero.image') {
      var priceSection = document.querySelector('.section-price');
      if (priceSection) priceSection.style.backgroundImage = "url('" + src.replace(/'/g, "\\'") + "')";
    }
  }

  function normalizeImagePath(item) {
    if (!item) return '';
    if (typeof item === 'string') return item.replace(/^\//, '');
    if (item.image) return String(item.image).replace(/^\//, '');
    return '';
  }

  function renderImages(selector, images) {
    var wrap = document.querySelector(selector);
    if (!wrap || !images) return;
    wrap.innerHTML = images.map(function (item) {
      var src = normalizeImagePath(item);
      if (!src) return '';
      return '<img src="' + escapeHtml(src) + '" alt="" class="welcome-img" loading="lazy">';
    }).join('');
  }

  window.SiteContent = { render: render };

  var isPreview = /(?:\?|&)preview=1(?:&|$)/.test(location.search);
  if (isPreview) {
    window.addEventListener('message', function (e) {
      if (!e.data || e.data.type !== 'site-preview' || !e.data.data) return;
      render(e.data.data);
    });
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'preview-ready' }, '*');
    }
  } else {
    fetch('content/site.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('Не удалось загрузить content/site.json');
        return res.json();
      })
      .then(render)
      .catch(function (err) {
        console.error(err);
        document.dispatchEvent(new CustomEvent('content:ready'));
      });
  }
})();
