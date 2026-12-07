// 공방 프로필 (P3, PRD F3) — docs/pages/maker.md
// 실제 제작자, 실사 완료일, 작업장·제작 사례 사진을 보여 주고, 사양이 있으면 이 공방의 가격과 주문 요청을 보여 준다.

(function () {
  const statusBox = document.getElementById('maker-status');
  const content = document.getElementById('maker-content');
  const priceBox = document.getElementById('maker-price');
  const orderPanel = document.getElementById('order-panel');
  const back = document.getElementById('back-link');
  const el = Shop.el;

  function linkButton(text, href) {
    const a = el('a', 'btn btn--secondary', text);
    a.href = href;
    return a;
  }

  function emptyBox(text, buttonText, href) {
    const box = el('div', 'empty');
    box.append(el('p', null, text));
    if (buttonText) box.append(linkButton(buttonText, href));
    return box;
  }

  function showError(text) {
    content.hidden = true;
    statusBox.replaceChildren(el('p', 'alert alert--error', text));
  }

  function row(label, value) {
    const tr = el('tr');
    const th = el('th', null, label);
    th.scope = 'row';
    tr.append(th, el('td', null, value));
    return tr;
  }

  function renderPhotos(targetId, photos, altText) {
    const target = document.getElementById(targetId);
    if (photos.length === 0) {
      target.replaceChildren(el('p', 'muted', '아직 올라온 사진이 없어요.'));
      return;
    }
    const grid = el('div', 'photo-grid');
    photos.forEach(function (p) {
      const img = document.createElement('img');
      img.src = db.storage.from('maker-photos').getPublicUrl(p.path).data.publicUrl;
      img.alt = altText;
      img.loading = 'lazy';
      grid.append(img);
    });
    target.replaceChildren(grid);
  }

  async function renderPrice(maker, spec) {
    const recommendHref = 'recommend.html?' + Shop.specQuery(spec);
    document.getElementById('maker-spec').textContent = Shop.specText(spec);
    priceBox.hidden = false;

    const { data, error } = await db
      .from('prices')
      .select('base_price, area_price, door_price, drawer_price, lead_days, max_width, max_height, max_depth')
      .eq('maker_id', maker.id)
      .eq('item', spec.item)
      .eq('material', spec.material)
      .maybeSingle();

    const result = document.getElementById('maker-price-result');
    if (error) {
      result.replaceChildren(el('p', 'alert alert--error', '이 공방의 가격을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'));
      return;
    }
    if (!data || data.max_width < spec.w || data.max_height < spec.h || data.max_depth < spec.d) {
      result.replaceChildren(emptyBox('이 공방은 입력한 치수를 만들 수 없어요. 다른 공방을 보거나 치수를 바꿔 보세요.', '추천 목록으로', recommendHref));
      return;
    }

    const price = Shop.makerPrice(data, maker.install_fee, spec);
    const table = el('table', 'table table--plain');
    const body = el('tbody');
    body.append(row('예상 제작 기간', '약 ' + data.lead_days + '일'));
    body.append(row('확정가 동의 후 추가금', '0원'));
    table.append(body);
    result.replaceChildren(el('p', 'price', Shop.won(price)), el('p', 'small muted', '이 공방의 가격 (배송·설치 포함)'), table);

    Shop.renderOrderPanel(orderPanel, maker.name, spec, price);
  }

  async function start() {
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const spec = Shop.readSpec(params);
    if (spec) back.href = 'recommend.html?' + Shop.specQuery(spec);

    if (!id) {
      content.hidden = true;
      statusBox.replaceChildren(emptyBox('공방을 찾지 못했어요.', '가격 확인으로', 'estimate.html'));
      return;
    }
    if (typeof db === 'undefined') {
      showError('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }

    statusBox.replaceChildren(el('p', 'muted', '공방 정보를 불러오는 중…'));

    const makerRes = await db
      .from('makers')
      .select('id, name, maker_name, install_fee, verified_at')
      .eq('id', id)
      .eq('is_verified', true)
      .maybeSingle();

    if (makerRes.error) {
      // id 형식이 잘못된 경우도 여기로 온다
      content.hidden = true;
      statusBox.replaceChildren(emptyBox('공방을 찾지 못했어요.', '가격 확인으로', 'estimate.html'));
      return;
    }
    const maker = makerRes.data;
    if (!maker) {
      content.hidden = true;
      statusBox.replaceChildren(emptyBox('공방을 찾지 못했어요.', '가격 확인으로', 'estimate.html'));
      return;
    }

    statusBox.replaceChildren();
    content.hidden = false;
    document.getElementById('maker-name').textContent = maker.name;
    document.title = maker.name + ' — 딱맞춤';

    const info = document.getElementById('maker-info');
    info.replaceChildren(
      row('실제 제작자', maker.maker_name),
      row('실사 완료일', Shop.dateText(maker.verified_at)),
      row('배송·설치비', Shop.won(maker.install_fee))
    );

    const photoRes = await db
      .from('maker_photos')
      .select('kind, path')
      .eq('maker_id', maker.id)
      .order('created_at', { ascending: true });

    if (photoRes.error) {
      const msg = el('p', 'alert alert--error', '사진을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      document.getElementById('photos-workshop').replaceChildren(msg);
      document.getElementById('photos-work').replaceChildren();
    } else {
      const photos = photoRes.data || [];
      renderPhotos('photos-workshop', photos.filter(function (p) { return p.kind === 'workshop'; }), maker.name + ' 작업장 사진');
      renderPhotos('photos-work', photos.filter(function (p) { return p.kind === 'work'; }), maker.name + ' 제작 사례 사진');
    }

    if (spec) {
      await renderPrice(maker, spec);
    } else {
      document.getElementById('maker-no-spec').hidden = false;
    }
  }

  start();
})();
