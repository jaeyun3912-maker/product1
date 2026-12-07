// 공방 추천 (P2, PRD F2) — docs/pages/recommend.md
// 받은 사양을 만들 수 있는 실사 완료 공방을 공방별 가격이 낮은 순으로 최대 3곳 보여 준다.

(function () {
  const statusBox = document.getElementById('recommend-status');
  const list = document.getElementById('maker-list');
  const specBox = document.getElementById('spec-summary');
  const orderPanel = document.getElementById('order-panel');
  const el = Shop.el;

  function linkButton(text, href, primary) {
    const a = el('a', 'btn ' + (primary ? 'btn--primary' : 'btn--secondary'), text);
    a.href = href;
    return a;
  }

  function showEmpty(text, buttonText, href) {
    list.replaceChildren();
    const box = el('div', 'empty');
    box.append(el('p', null, text));
    box.append(linkButton(buttonText, href, false));
    statusBox.replaceChildren(box);
  }

  function showError(text) {
    list.replaceChildren();
    statusBox.replaceChildren(el('p', 'alert alert--error', text));
  }

  function showLoading() {
    statusBox.replaceChildren(el('p', 'muted', '공방을 찾는 중…'));
    list.replaceChildren(el('div', 'skeleton'), el('div', 'skeleton'), el('div', 'skeleton'));
  }

  function row(label, value) {
    const tr = el('tr');
    const th = el('th', null, label);
    th.scope = 'row';
    tr.append(th, el('td', null, value));
    return tr;
  }

  function makerCard(m, spec) {
    const card = el('article', 'card maker-card');
    card.append(el('h3', null, m.name));
    card.append(el('p', 'price', Shop.won(m.price)));
    card.append(el('p', 'small muted', '이 공방의 가격 (배송·설치 포함)'));

    const table = el('table', 'table table--plain');
    const body = el('tbody');
    body.append(row('실제 제작자', m.maker_name));
    body.append(row('실사 완료일', Shop.dateText(m.verified_at)));
    body.append(row('예상 제작 기간', '약 ' + m.lead_days + '일'));
    table.append(body);
    card.append(table);

    const actions = el('div', 'card-actions');
    actions.append(linkButton('공방 프로필 보기', 'maker.html?id=' + encodeURIComponent(m.id) + '&' + Shop.specQuery(spec), false));
    const orderBtn = el('button', 'btn btn--secondary', '이 공방에 주문 요청');
    orderBtn.type = 'button';
    orderBtn.addEventListener('click', function () {
      Shop.renderOrderPanel(orderPanel, m.name, spec, m.price);
      orderPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    actions.append(orderBtn);
    card.append(actions);
    return card;
  }

  async function start() {
    const spec = Shop.readSpec(new URLSearchParams(location.search));
    if (!spec) {
      specBox.hidden = true;
      showEmpty('사양을 다시 입력해 주세요.', '가격 확인으로', 'estimate.html');
      return;
    }
    document.getElementById('spec-text').textContent = Shop.specText(spec);

    if (typeof db === 'undefined') {
      showError('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }

    showLoading();

    const { data, error } = await db
      .from('prices')
      .select('maker_id, base_price, area_price, door_price, drawer_price, lead_days, makers!inner(id, name, maker_name, install_fee, verified_at, is_verified)')
      .eq('item', spec.item)
      .eq('material', spec.material)
      .gte('max_width', spec.w)
      .gte('max_height', spec.h)
      .gte('max_depth', spec.d)
      .eq('makers.is_verified', true);

    if (error) {
      showError('공방 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }
    if (!data || data.length === 0) {
      showEmpty('이 치수를 만들 수 있는 공방이 아직 없어요. 치수를 바꿔 보세요.', '치수 바꾸기', 'estimate.html');
      return;
    }

    const makers = data
      .map(function (r) {
        return {
          id: r.makers.id,
          name: r.makers.name,
          maker_name: r.makers.maker_name,
          verified_at: r.makers.verified_at,
          lead_days: r.lead_days,
          price: Shop.makerPrice(r, r.makers.install_fee, spec),
        };
      })
      .sort(function (a, b) { return a.price - b.price; })
      .slice(0, 3);

    statusBox.replaceChildren(el('p', 'muted', '만들 수 있는 공방 ' + makers.length + '곳을 가격이 낮은 순으로 보여 드려요.'));
    list.replaceChildren.apply(list, makers.map(function (m) { return makerCard(m, spec); }));
  }

  start();
})();
