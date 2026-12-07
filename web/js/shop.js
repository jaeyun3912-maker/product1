// 공방 추천(recommend.html)과 공방 프로필(maker.html)이 같이 쓰는 기능
// - 주소의 사양 값 읽기, 공방별 가격 계산, 주문 요청 구역(요청 내용 복사 + 카카오톡 채널)

// ▼ 카카오톡 채널을 만들면 여기에 주소를 넣는다. (예: 'https://pf.kakao.com/_abcde')
//   비어 있으면 채널 버튼 대신 "채널 준비 중" 안내가 나온다. https:// 로 시작하는 주소만 쓴다.
// 채널 홈: https://pf.kakao.com/_wtxlxmX · 버튼은 요청 내용을 바로 붙여 넣도록 채팅창(/chat)으로 연결한다.
const KAKAO_CHANNEL_URL = 'https://pf.kakao.com/_wtxlxmX/chat';

const Shop = (function () {
  // 첫 운영 범위 (docs/PRD.md 4-0절)
  const LABELS = {
    item: { cabinet: '수납장' },
    mat: { lpm: 'LPM 화이트', ply: '자작 합판' },
    door: { open: '오픈형', door: '여닫이 문' },
  };
  // js/estimate.js 의 LIMITS와 같다
  const LIMITS = { w: [200, 3000], h: [200, 2400], d: [150, 800] };

  function won(n) {
    return n.toLocaleString('ko-KR') + '원';
  }

  function dateText(value) {
    if (!value) return '—';
    const p = String(value).split('-');
    return p.length === 3 ? Number(p[0]) + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일' : '—';
  }

  // 주소의 ?item=&w=&h=&d=&mat=&door= 를 읽는다. 하나라도 없거나 범위 밖이면 null.
  function readSpec(params) {
    const spec = {
      item: params.get('item'),
      material: params.get('mat'),
      door: params.get('door'),
      w: Number(params.get('w')),
      h: Number(params.get('h')),
      d: Number(params.get('d')),
    };
    if (!LABELS.item[spec.item] || !LABELS.mat[spec.material] || !LABELS.door[spec.door]) return null;
    const ok = ['w', 'h', 'd'].every(function (k) {
      return Number.isInteger(spec[k]) && spec[k] >= LIMITS[k][0] && spec[k] <= LIMITS[k][1];
    });
    return ok ? spec : null;
  }

  function specQuery(spec) {
    return new URLSearchParams({
      item: spec.item, w: spec.w, h: spec.h, d: spec.d, mat: spec.material, door: spec.door,
    }).toString();
  }

  function specText(spec) {
    return LABELS.item[spec.item] + ' · ' + spec.w + '×' + spec.h + '×' + spec.d + 'mm · ' +
      LABELS.mat[spec.material] + ' · ' + LABELS.door[spec.door];
  }

  // 공방별 가격 — docs/DB.md 2-3절, js/estimate.js 의 makerPrice와 같은 식이어야 한다.
  function boardArea(spec) {
    return (2 * spec.h * spec.d + 2 * spec.w * spec.d + spec.w * spec.h) / 1e6;
  }
  function makerPrice(row, installFee, spec) {
    let price = row.base_price + Math.round(boardArea(spec) * row.area_price);
    if (spec.door === 'door') price += row.door_price;
    if (spec.door === 'door_drawer') price += row.door_price + row.drawer_price;
    return price + installFee;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function orderText(makerName, spec, price) {
    return [
      '[딱맞춤 주문 요청]',
      '공방: ' + makerName,
      '품목: ' + LABELS.item[spec.item],
      '치수: 가로 ' + spec.w + ' × 높이 ' + spec.h + ' × 깊이 ' + spec.d + ' mm',
      '소재: ' + LABELS.mat[spec.material],
      '문: ' + LABELS.door[spec.door],
      '화면에 나온 가격: ' + won(price) + ' (배송·설치 포함)',
      '',
      '공간 사진과 희망 설치일을 함께 보내 주세요.',
    ].join('\n');
  }

  // 주문 요청 구역을 container 안에 그린다. (docs/pages/recommend.md 4절 6번)
  function renderOrderPanel(container, makerName, spec, price) {
    const text = orderText(makerName, spec, price);
    container.replaceChildren();

    container.append(el('p', 'eyebrow', '주문 요청'));
    container.append(el('h2', null, makerName + '에 요청하기'));
    container.append(el('p', 'small muted', '아래 요청 내용을 복사해 카카오톡 채널에 붙여 넣어 보내 주세요. 확정가를 안내해 드려요.'));

    const box = el('p', 'order-text', text);
    container.append(box);

    const status = el('div');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');

    const actions = el('div', 'card-actions');

    const copyBtn = el('button', 'btn btn--secondary btn--block', '요청 내용 복사');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', function () {
      function done() {
        status.replaceChildren(el('p', 'alert alert--success', '요청 내용을 복사했어요. 채널에 붙여 넣어 보내 주세요.'));
      }
      function fallback() {
        const range = document.createRange();
        range.selectNodeContents(box);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        status.replaceChildren(el('p', 'alert alert--error', '자동으로 복사하지 못했어요. 선택된 글을 길게 눌러 복사해 주세요.'));
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
    actions.append(copyBtn);

    if (KAKAO_CHANNEL_URL.indexOf('https://') === 0) {
      const link = el('a', 'btn btn--primary btn--block', '카카오톡 채널로 보내기');
      link.href = KAKAO_CHANNEL_URL;
      link.target = '_blank';
      link.rel = 'noopener';
      actions.append(link);
    } else {
      const wait = el('button', 'btn btn--primary btn--block', '카카오톡 채널 준비 중');
      wait.type = 'button';
      wait.disabled = true;
      actions.append(wait);
      actions.append(el('p', 'small muted', '채널을 여는 대로 이 버튼으로 바로 보낼 수 있어요.'));
    }

    container.append(actions);
    container.append(status);
    container.append(el('p', 'small muted', '확정가에 동의한 뒤에는 금액이 바뀌지 않아요.'));
    container.hidden = false;
  }

  return {
    LABELS: LABELS, won: won, dateText: dateText, readSpec: readSpec, specQuery: specQuery,
    specText: specText, makerPrice: makerPrice, el: el, renderOrderPanel: renderOrderPanel,
  };
})();
