// 랜딩 · 가격 확인 (P1, PRD F1)
// 가격은 docs/DB.md 2-3절 계산식으로, 실사 완료 공방의 단가표(prices)에서 계산한다.

(function () {
  const form = document.getElementById('estimate-form');
  const submitBtn = document.getElementById('estimate-submit');
  const statusBox = document.getElementById('estimate-status');
  const output = document.getElementById('estimate-output');
  const preview = document.getElementById('preview');

  const LIMITS = {
    w: { min: 200, max: 3000, name: '가로' },
    h: { min: 200, max: 2400, name: '높이' },
    d: { min: 150, max: 800, name: '깊이' },
  };

  function won(n) {
    return n.toLocaleString('ko-KR') + '원';
  }

  function readSpec() {
    return {
      item: form.querySelector('input[name="item"]:checked').value,
      material: form.querySelector('input[name="material"]:checked').value,
      door: form.querySelector('input[name="door"]:checked').value,
      w: Number(document.getElementById('w').value),
      h: Number(document.getElementById('h').value),
      d: Number(document.getElementById('d').value),
    };
  }

  // 상태 문구: 사용자 입력이 섞일 수 있으므로 textContent로만 넣는다.
  function showStatus(type, text, action) {
    statusBox.replaceChildren();
    const p = document.createElement('p');
    p.textContent = text;
    if (type === 'error' || type === 'success') {
      p.className = 'alert alert--' + type;
      statusBox.append(p);
    } else if (type === 'empty') {
      const box = document.createElement('div');
      box.className = 'empty';
      box.append(p);
      if (action) box.append(action);
      statusBox.append(box);
    } else {
      p.className = 'muted';
      statusBox.append(p);
    }
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.textContent = isLoading ? '확인하는 중…' : '가격 확인';
  }

  function validate(spec) {
    let message = '';
    Object.keys(LIMITS).forEach(function (key) {
      const rule = LIMITS[key];
      const box = document.getElementById(key).closest('.input-unit');
      const ok = Number.isFinite(spec[key]) && spec[key] >= rule.min && spec[key] <= rule.max;
      box.classList.toggle('is-invalid', !ok);
      if (!ok && !message) {
        message = rule.name + '는 ' + rule.min.toLocaleString('ko-KR') + '~' + rule.max.toLocaleString('ko-KR') + 'mm 사이로 넣어 주세요.';
      }
    });
    return message;
  }

  // 공방별 가격: js/shop.js 의 Shop.makerPrice 하나만 쓴다.
  // 공방 추천·공방 프로필과 같은 식이라 가격 범위와 공방별 가격이 항상 일치한다.
  function makerPrice(row, spec) {
    return Shop.makerPrice(row, row.makers.install_fee, spec);
  }

  function recommendUrl(spec) {
    const q = new URLSearchParams({
      item: spec.item, w: spec.w, h: spec.h, d: spec.d, mat: spec.material, door: spec.door,
    });
    return 'recommend.html?' + q.toString();
  }

  function retryButton() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--secondary';
    btn.textContent = '치수 다시 입력';
    btn.addEventListener('click', function () { document.getElementById('w').focus(); });
    return btn;
  }

  async function onSubmit(event) {
    event.preventDefault();
    output.hidden = true;

    const spec = readSpec();
    const invalid = validate(spec);
    if (invalid) {
      showStatus('error', invalid);
      return;
    }

    if (typeof db === 'undefined') {
      showStatus('error', '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }

    setLoading(true);
    showStatus('loading', '가격을 계산하는 중…');

    const { data, error } = await db
      .from('prices')
      .select('maker_id, base_price, area_price, door_price, drawer_price, lead_days, makers!inner(install_fee, is_verified)')
      .eq('item', spec.item)
      .eq('material', spec.material)
      .gte('max_width', spec.w)
      .gte('max_height', spec.h)
      .gte('max_depth', spec.d)
      .eq('makers.is_verified', true);

    setLoading(false);

    if (error) {
      showStatus('error', '가격 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }

    if (!data || data.length === 0) {
      showStatus('empty', '이 치수를 만들 수 있는 공방이 아직 없어요. 치수를 바꿔 보세요.', retryButton());
      return;
    }

    const prices = data.map(function (row) { return makerPrice(row, spec); });
    const days = data.map(function (row) { return row.lead_days; });
    const lo = Math.min.apply(null, prices);
    const hi = Math.max.apply(null, prices);
    const dLo = Math.min.apply(null, days);
    const dHi = Math.max.apply(null, days);

    document.getElementById('price-range').textContent = lo === hi ? won(lo) : won(lo) + ' ~ ' + won(hi);
    document.getElementById('maker-count').textContent = data.length + '곳';
    document.getElementById('lead-days').textContent = dLo === dHi ? '약 ' + dLo + '일' : '약 ' + dLo + '~' + dHi + '일';
    document.getElementById('recommend-link').href = recommendUrl(spec);

    statusBox.replaceChildren();
    output.hidden = false;
  }

  // 2D 미리보기 (PRD 5절: 3D 대신 단순 2D)
  const SVG = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs) {
    const el = document.createElementNS(SVG, name);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  function drawPreview() {
    const spec = readSpec();
    const w = Math.min(3000, Math.max(200, spec.w || 200));
    const h = Math.min(2400, Math.max(200, spec.h || 200));
    const s = Math.min(260 / w, 96 / h);
    const W = w * s, H = h * s, x = (300 - W) / 2, y = (120 - H) / 2;
    const cols = Math.max(1, Math.min(4, Math.round(w / 450)));

    preview.replaceChildren(svgEl('rect', { x: x, y: y, width: W, height: H, rx: 3, class: 'preview__body' }));
    for (let i = 1; i < cols; i++) {
      const cx = x + (W * i) / cols;
      preview.append(svgEl('line', { x1: cx, y1: y, x2: cx, y2: y + H, class: 'preview__line' }));
    }
    if (spec.door === 'open') {
      const rows = Math.max(1, Math.round(h / 350));
      for (let r = 1; r < rows; r++) {
        const ry = y + (H * r) / rows;
        preview.append(svgEl('line', { x1: x, y1: ry, x2: x + W, y2: ry, class: 'preview__line' }));
      }
    } else {
      if (spec.door === 'door_drawer') {
        const dy = y + H * 0.3;
        preview.append(svgEl('line', { x1: x, y1: dy, x2: x + W, y2: dy, class: 'preview__line' }));
      }
      const ky = y + H * (spec.door === 'door_drawer' ? 0.62 : 0.5);
      for (let j = 0; j < cols; j++) {
        const kx = x + (W * (j + 0.5)) / cols + (j % 2 ? -1 : 1) * (W / cols) * 0.35;
        preview.append(svgEl('circle', { cx: kx, cy: ky, r: 2.4, class: 'preview__knob' }));
      }
    }
  }

  // 상황별 예시 치수: 누르면 치수 칸을 채운다. 치수가 예시와 같을 때만 그 버튼이 눌린 상태로 보인다.
  const presets = Array.from(document.querySelectorAll('#presets .preset'));

  function syncPresets() {
    const spec = readSpec();
    presets.forEach(function (btn) {
      const same = Number(btn.dataset.w) === spec.w && Number(btn.dataset.h) === spec.h && Number(btn.dataset.d) === spec.d;
      btn.setAttribute('aria-pressed', same ? 'true' : 'false');
    });
  }

  presets.forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.getElementById('w').value = btn.dataset.w;
      document.getElementById('h').value = btn.dataset.h;
      document.getElementById('d').value = btn.dataset.d;
      form.dispatchEvent(new Event('change'));
    });
  });

  // 사양을 바꾸면 이전 결과는 숨긴다.
  function onChange() {
    syncPresets();
    drawPreview();
    if (!output.hidden) {
      output.hidden = true;
      showStatus('idle', '사양이 바뀌었어요. 가격 확인을 다시 눌러 주세요.');
    }
  }

  form.addEventListener('submit', onSubmit);
  form.addEventListener('input', onChange);
  form.addEventListener('change', onChange);

  // 첫 화면의 상황 버튼(estimate.html?w=1200&h=750&d=350)으로 들어오면 그 치수를 채운다.
  // 범위를 벗어난 값은 무시하고 기본값을 둔다.
  (function fillFromAddress() {
    const params = new URLSearchParams(location.search);
    Object.keys(LIMITS).forEach(function (key) {
      const v = Number(params.get(key));
      if (params.has(key) && Number.isInteger(v) && v >= LIMITS[key].min && v <= LIMITS[key].max) {
        document.getElementById(key).value = v;
      }
    });
  })();

  syncPresets();
  drawPreview();
})();
