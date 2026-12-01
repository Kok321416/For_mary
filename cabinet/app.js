(function () {
  'use strict';

  var state = {
    data: null,
    tab: 'hero',
  };

  var loginView = document.getElementById('login-view');
  var appView = document.getElementById('app-view');
  var loginForm = document.getElementById('login-form');
  var loginError = document.getElementById('login-error');
  var tabsEl = document.getElementById('tabs');
  var editorEl = document.getElementById('editor');
  var statusEl = document.getElementById('status');

  var TABS = [
    { id: 'hero', label: 'Главная' },
    { id: 'need', label: 'Запросы' },
    { id: 'results', label: 'Результаты' },
    { id: 'education', label: 'Образование' },
    { id: 'price', label: 'Цены' },
    { id: 'about', label: 'Обо мне' },
    { id: 'gallery', label: 'Картинки' },
    { id: 'faq', label: 'FAQ' },
    { id: 'contacts', label: 'Контакты' },
  ];

  function api(action, options) {
    options = options || {};
    options.credentials = 'same-origin';
    var url = 'api.php?action=' + encodeURIComponent(action);
    return fetch(url, options).then(function (res) {
      return res.text().then(function (text) {
        var body;
        try {
          body = JSON.parse(text);
        } catch (e) {
          throw new Error('Сервер вернул не JSON. Проверьте PHP / api.php');
        }
        if (!res.ok || body.ok === false) {
          throw new Error((body && body.error) || ('Ошибка запроса: ' + res.status));
        }
        return body;
      });
    });
  }

  function showStatus(text, isError) {
    statusEl.hidden = false;
    statusEl.textContent = text;
    statusEl.classList.toggle('is-error', !!isError);
    clearTimeout(showStatus._t);
    showStatus._t = setTimeout(function () { statusEl.hidden = true; }, 4000);
  }

  function field(label, inputHtml) {
    return '<label>' + label + inputHtml + '</label>';
  }

  function textInput(path, value) {
    return '<input type="text" data-path="' + path + '" value="' + escapeAttr(value || '') + '">';
  }

  function textArea(path, value) {
    return '<textarea data-path="' + path + '">' + escapeHtml(value || '') + '</textarea>';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
  }

  function getByPath(obj, path) {
    return path.split('.').reduce(function (acc, key) {
      if (acc == null) return undefined;
      var m = key.match(/^(\w+)\[(\d+)\]$/);
      if (m) return acc[m[1]][Number(m[2])];
      return acc[key];
    }, obj);
  }

  function setByPath(obj, path, value) {
    var parts = path.split('.');
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      var p = parts[i];
      var m = p.match(/^(\w+)\[(\d+)\]$/);
      if (m) {
        cur = cur[m[1]][Number(m[2])];
      } else {
        if (cur[p] == null || typeof cur[p] !== 'object') cur[p] = {};
        cur = cur[p];
      }
    }
    var last = parts[parts.length - 1];
    var lm = last.match(/^(\w+)\[(\d+)\]$/);
    if (lm) cur[lm[1]][Number(lm[2])] = value;
    else cur[last] = value;
  }

  function collectFields() {
    editorEl.querySelectorAll('[data-path]').forEach(function (el) {
      setByPath(state.data, el.getAttribute('data-path'), el.value);
    });
    editorEl.querySelectorAll('[data-list-path]').forEach(function (el) {
      var path = el.getAttribute('data-list-path');
      var lines = el.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      setByPath(state.data, path, lines);
    });
  }

  function imageField(path, value) {
    var src = value || '';
    return (
      '<div class="row">' +
        '<img class="preview" src="../' + escapeAttr(src) + '" alt="" onerror="this.style.opacity=0.3">' +
        '<div style="flex:1;display:grid;gap:0.5rem">' +
          textInput(path, src) +
          '<input type="file" accept="image/*" data-upload-for="' + escapeAttr(path) + '">' +
        '</div>' +
      '</div>'
    );
  }

  function renderTabs() {
    tabsEl.innerHTML = TABS.map(function (t) {
      return '<button type="button" class="tab' + (t.id === state.tab ? ' is-active' : '') + '" data-tab="' + t.id + '">' + t.label + '</button>';
    }).join('');
  }

  function renderEditor() {
    collectFields();
    var d = state.data;
    var html = '';

    if (state.tab === 'hero') {
      html =
        '<section class="card"><h2>Главный экран</h2>' +
        field('Имя', textInput('hero.name', d.hero.name)) +
        field('Описание', textArea('hero.tagline', d.hero.tagline)) +
        field('Текст кнопки', textInput('hero.cta', d.hero.cta)) +
        '<h3>Фото</h3>' + imageField('hero.image', d.hero.image) +
        '</section>';
    }

    if (state.tab === 'need') {
      html =
        '<section class="card"><h2>Запросы</h2>' +
        field('Заголовок', textInput('need.title', d.need.title)) +
        field('Список (каждый пункт с новой строки)', '<textarea data-list-path="need.items">' + escapeHtml((d.need.items || []).join('\n')) + '</textarea>') +
        field('Примечание', textArea('need.note', d.need.note)) +
        '</section>';
    }

    if (state.tab === 'results') {
      html =
        '<section class="card"><h2>Результаты</h2>' +
        field('Заголовок', textInput('results.title', d.results.title)) +
        field('Карточки (каждая с новой строки)', '<textarea data-list-path="results.items">' + escapeHtml((d.results.items || []).join('\n')) + '</textarea>') +
        '</section>';
    }

    if (state.tab === 'education') {
      html =
        '<section class="card"><h2>Образование</h2>' +
        field('Заголовок', textInput('education.title', d.education.title)) +
        field('Заголовок документов', textInput('education.diplomas_title', d.education.diplomas_title)) +
        '<h3>Компетенции</h3>' +
        (d.education.items || []).map(function (item, i) {
          return (
            '<div class="list-block">' +
              field('Название', textInput('education.items[' + i + '].label', item.label)) +
              field('Описание', textInput('education.items[' + i + '].text', item.text)) +
            '</div>'
          );
        }).join('') +
        '<h3>Документы</h3>' +
        (d.education.diplomas || []).map(function (doc, i) {
          var multi = (doc.images && doc.images.length) ? doc.images.join('\n') : '';
          return (
            '<div class="list-block">' +
              field('Подпись', textInput('education.diplomas[' + i + '].alt', doc.alt)) +
              field('Подсказка', textInput('education.diplomas[' + i + '].hint', doc.hint)) +
              '<h4>Одно фото</h4>' + imageField('education.diplomas[' + i + '].image', doc.image || '') +
              field('Несколько страниц (пути по одному в строке)', '<textarea data-list-path="education.diplomas[' + i + '].images">' + escapeHtml(multi) + '</textarea>') +
            '</div>'
          );
        }).join('') +
        '</section>';
    }

    if (state.tab === 'price') {
      html =
        '<section class="card"><h2>Цены</h2>' +
        field('Заголовок', textInput('price.title', d.price.title)) +
        field('Текст кнопки', textInput('price.cta', d.price.cta)) +
        (d.price.cards || []).map(function (card, i) {
          return (
            '<div class="list-block">' +
              field('Название', textInput('price.cards[' + i + '].title', card.title)) +
              field('Цена', textInput('price.cards[' + i + '].value', card.value)) +
              field('Длительность', textInput('price.cards[' + i + '].duration', card.duration)) +
              field('Описание', textArea('price.cards[' + i + '].description', card.description)) +
            '</div>'
          );
        }).join('') +
        '</section>';
    }

    if (state.tab === 'about') {
      html =
        '<section class="card"><h2>Обо мне</h2>' +
        field('Заголовок секции', textInput('about.title', d.about.title)) +
        field('Заголовок «Мой подход»', textInput('about.approach_title', d.about.approach_title)) +
        field('Абзацы «Мой подход» (через пустую строку можно HTML)', '<textarea data-list-path="about.approach_paragraphs">' + escapeHtml((d.about.approach_paragraphs || []).join('\n\n')) + '</textarea>') +
        field('Заголовок «Атмосфера»', textInput('about.atmosphere_title', d.about.atmosphere_title)) +
        field('Вводная «Атмосфера»', textArea('about.atmosphere_lead', d.about.atmosphere_lead)) +
        field('Абзацы «Атмосфера»', '<textarea data-list-path="about.atmosphere_paragraphs">' + escapeHtml((d.about.atmosphere_paragraphs || []).join('\n\n')) + '</textarea>') +
        field('Заголовок суперсил', textInput('about.superpowers_title', d.about.superpowers_title)) +
        '<h3>Фото суперсил</h3>' + imageField('about.superpowers_image', d.about.superpowers_image) +
        (d.about.superpowers || []).map(function (sp, i) {
          return (
            '<div class="list-block">' +
              field('Название', textInput('about.superpowers[' + i + '].title', sp.title)) +
              field('Текст', textArea('about.superpowers[' + i + '].text', sp.text)) +
            '</div>'
          );
        }).join('') +
        field('Заголовок блока «Обо мне»', textInput('about.about_me_title', d.about.about_me_title)) +
        field('Бонусная строка', textInput('about.about_me_bonus', d.about.about_me_bonus)) +
        field('Введение', textArea('about.about_me_intro', d.about.about_me_intro)) +
        field('Абзацы «Обо мне»', '<textarea data-list-path="about.about_me_paragraphs">' + escapeHtml((d.about.about_me_paragraphs || []).join('\n\n')) + '</textarea>') +
        '</section>';
    }

    if (state.tab === 'gallery') {
      html =
        '<section class="card"><h2>Картинки блоков</h2>' +
        field('Текст «Если это про вас»', textArea('welcome.text', d.welcome.text)) +
        field('Картинки welcome (пути по строкам)', '<textarea data-list-path="welcome.images">' + escapeHtml((d.welcome.images || []).join('\n')) + '</textarea>') +
        field('Заголовок «Терапия со мной»', textInput('therapy.title', d.therapy.title)) +
        field('Картинки therapy (пути по строкам)', '<textarea data-list-path="therapy.images">' + escapeHtml((d.therapy.images || []).join('\n')) + '</textarea>') +
        '<p class="muted">Чтобы заменить картинку: загрузите файл ниже, скопируйте полученный путь в список.</p>' +
        '<div class="list-block"><strong>Быстрая загрузка</strong><input type="file" id="quick-upload" accept="image/*"><p id="quick-upload-result" class="muted"></p></div>' +
        '</section>';
    }

    if (state.tab === 'faq') {
      html =
        '<section class="card"><h2>FAQ</h2>' +
        field('Заголовок', textInput('faq.title', d.faq.title)) +
        (d.faq.items || []).map(function (item, i) {
          return (
            '<div class="list-block">' +
              field('Вопрос', textInput('faq.items[' + i + '].question', item.question)) +
              field('Ответ', textArea('faq.items[' + i + '].answer', item.answer)) +
            '</div>'
          );
        }).join('') +
        '</section>';
    }

    if (state.tab === 'contacts') {
      html =
        '<section class="card"><h2>Контакты и прочее</h2>' +
        field('Telegram', textInput('contacts.telegram', d.contacts.telegram)) +
        field('Email', textInput('contacts.email', d.contacts.email)) +
        field('Телефон', textInput('contacts.phone', d.contacts.phone)) +
        field('Заголовок блока контактов', textInput('contacts_section.title', d.contacts_section.title)) +
        field('Заголовок вкладки браузера', textInput('meta.title', d.meta.title)) +
        field('Подвал', textInput('meta.footer', d.meta.footer)) +
        field('Текст призыва', textInput('cta.text', d.cta.text)) +
        field('Кнопка призыва', textInput('cta.button', d.cta.button)) +
        field('Заголовок попапа', textInput('popup.title', d.popup.title)) +
        field('Текст попапа', textInput('popup.text', d.popup.text)) +
        '</section>';
    }

    editorEl.innerHTML = html;
  }

  function splitParagraphs(text) {
    return String(text || '')
      .split(/\n\s*\n/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  // Special handling: approach/atmosphere/about_me paragraphs use blank-line split when collecting from those textareas
  var originalCollect = collectFields;
  collectFields = function () {
    originalCollect();
    var map = {
      'about.approach_paragraphs': true,
      'about.atmosphere_paragraphs': true,
      'about.about_me_paragraphs': true,
    };
    editorEl.querySelectorAll('[data-list-path]').forEach(function (el) {
      var path = el.getAttribute('data-list-path');
      if (!map[path]) return;
      setByPath(state.data, path, splitParagraphs(el.value));
    });
  };

  function bindEditorEvents() {
    editorEl.onchange = function (e) {
      var input = e.target;
      if (input.matches('input[type="file"][data-upload-for]')) {
        uploadFile(input.files[0]).then(function (path) {
          var targetPath = input.getAttribute('data-upload-for');
          var textInputEl = editorEl.querySelector('[data-path="' + targetPath + '"]');
          if (textInputEl) textInputEl.value = path;
          setByPath(state.data, targetPath, path);
          var preview = input.closest('.row') && input.closest('.row').querySelector('.preview');
          if (preview) preview.src = '../' + path;
          showStatus('Картинка загружена: ' + path);
        }).catch(function (err) {
          showStatus(err.message, true);
        });
      }
      if (input.id === 'quick-upload' && input.files[0]) {
        uploadFile(input.files[0]).then(function (path) {
          var out = document.getElementById('quick-upload-result');
          if (out) out.textContent = 'Путь: ' + path + ' — вставьте в список выше';
          showStatus('Картинка загружена: ' + path);
        }).catch(function (err) {
          showStatus(err.message, true);
        });
      }
    };
  }

  function uploadFile(file) {
    if (!file) return Promise.reject(new Error('Файл не выбран'));
    var fd = new FormData();
    fd.append('file', file);
    fd.append('action', 'upload');
    return fetch('api.php?action=upload', { method: 'POST', body: fd })
      .then(function (res) {
        return res.json().then(function (body) {
          if (!res.ok || !body.ok) throw new Error(body.error || 'Ошибка загрузки');
          return body.path;
        });
      });
  }

  function showApp() {
    loginView.hidden = true;
    appView.hidden = false;
    renderTabs();
    renderEditor();
    bindEditorEvents();
  }

  function showLogin() {
    appView.hidden = true;
    loginView.hidden = false;
  }

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    loginError.hidden = true;
    loginError.textContent = '';
    var fd = new FormData(loginForm);
    var btn = loginForm.querySelector('button[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Вход...';
    }
    api('login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: fd.get('username'),
        password: fd.get('password'),
      }),
    }).then(function () {
      return api('get');
    }).then(function (res) {
      state.data = res.data;
      showApp();
    }).catch(function (err) {
      loginError.hidden = false;
      loginError.textContent = err.message || 'Не удалось войти';
    }).finally(function () {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Войти';
      }
    });
  });

  document.getElementById('btn-logout').addEventListener('click', function () {
    api('logout', { method: 'POST' }).finally(function () {
      state.data = null;
      showLogin();
    });
  });

  document.getElementById('btn-save').addEventListener('click', function () {
    collectFields();
    api('save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: state.data }),
    }).then(function () {
      showStatus('Сохранено. Обновите сайт (Ctrl+F5).');
    }).catch(function (err) {
      showStatus(err.message, true);
    });
  });

  tabsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-tab]');
    if (!btn) return;
    collectFields();
    state.tab = btn.getAttribute('data-tab');
    renderTabs();
    renderEditor();
    bindEditorEvents();
  });

  api('status').then(function (res) {
    if (!res.logged_in) return;
    return api('get').then(function (body) {
      state.data = body.data;
      showApp();
    });
  }).catch(function () {
    showLogin();
  });
})();
