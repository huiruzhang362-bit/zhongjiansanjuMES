
(function () {
  var MOCK = [
    { name: 'HY2026-管材-排版01-1', amount: 34, fin: 34, mat: 'Q355B', th: 6.0, tags: '6000.0#1200.0', resolved: true, ct: '2026-12-09 09:12:31', tube: true },
    { name: 'HY2026-管材-排版01-2', amount: 28, fin: 0, mat: 'Q355B', th: 6.0, tags: '5800.0#1100.0', resolved: true, ct: '2026-12-09 10:04:02', tube: true },
    { name: 'HY2026-管材-排版02-1', amount: 41, fin: 12, mat: '20#', th: 4.5, tags: '6200.0#900.0', resolved: true, ct: '2026-12-08 15:22:48', tube: true },
    { name: 'HY2026-管材-排版02-2', amount: 19, fin: 0, mat: '20#', th: 4.5, tags: '5400.0#800.0', resolved: true, ct: '2026-12-08 16:10:05', tube: true },
    { name: 'HY2026-管材-补件-01', amount: 7, fin: 7, mat: 'Q345B', th: 8.0, tags: '3000.0#600.0', resolved: true, ct: '2026-12-07 11:35:20', tube: true },
    { name: 'HY2026-管材-补件-02', amount: 5, fin: 0, mat: 'Q345B', th: 8.0, tags: '2800.0#500.0', resolved: false, ct: '2026-12-07 13:02:44', tube: true },
    { name: '20230616001-排版1-3 - 副本-排版11-1', amount: 1, fin: 0, mat: '铁板', th: 4.0, tags: '3000.0#1500.0', resolved: true, ct: '2023-06-18 21:39:31', tube: false },
    { name: 'HY2026-平面-排版11-1', amount: 16, fin: 16, mat: '镀锌板', th: 2.0, tags: '2400.0#1200.0', resolved: true, ct: '2026-12-06 09:20:10', tube: false },
    { name: 'HY2026-平面-排版11-2', amount: 22, fin: 6, mat: '镀锌板', th: 2.0, tags: '2400.0#1200.0', resolved: true, ct: '2026-12-06 10:02:36', tube: false },
    { name: 'HY2026-平面-排版12-1', amount: 13, fin: 0, mat: '冷轧板', th: 1.5, tags: '2000.0#1000.0', resolved: true, ct: '2026-12-05 14:41:09', tube: false },
    { name: 'HY2026-平面-排版12-2', amount: 9, fin: 0, mat: '冷轧板', th: 1.5, tags: '2000.0#1000.0', resolved: false, ct: '2026-12-05 15:03:52', tube: false },
    { name: 'HY2026-平面-补件-01', amount: 3, fin: 3, mat: '花纹板', th: 3.0, tags: '1500.0#800.0', resolved: true, ct: '2026-12-04 08:15:33', tube: false },
    { name: 'HY2026-平面-补件-02', amount: 4, fin: 0, mat: '花纹板', th: 3.0, tags: '1500.0#800.0', resolved: true, ct: '2026-12-04 09:26:18', tube: false },
    { name: 'HY2026-管材-排版03-1', amount: 26, fin: 26, mat: 'Q235B', th: 5.0, tags: '5000.0#1000.0', resolved: true, ct: '2026-12-03 17:44:27', tube: true }
  ];
  var state = { page: 1, size: 10, category: '3', tube: 'true', keyword: '' };

  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function filtered() {
    var tube = state.tube === 'true';
    return MOCK.filter(function (t) {
      if (t.tube !== tube) return false;
      if (state.keyword && t.name.indexOf(state.keyword) === -1) return false;
      if (state.category === '2') return t.fin >= t.amount;
      if (state.category === '3') return t.fin < t.amount;
      return true;
    });
  }

  function render() {
    var list = filtered();
    var start = (state.page - 1) * state.size;
    var pageRows = list.slice(start, start + state.size);
    var body = el('moheBody');
    if (!pageRows.length) {
      body.innerHTML = '';
      el('moheEmpty').style.display = 'block';
    } else {
      el('moheEmpty').style.display = 'none';
      body.innerHTML = pageRows.map(function (t, i) {
        var done = t.fin >= t.amount;
        return '<tr>' +
          '<td><div class="mohe-thumb">' + (t.tube ? '管' : '板') + '</div></td>' +
          '<td><div class="mohe-name" title="' + esc(t.name) + '">' + esc(t.name) + '</div></td>' +
          '<td>' + t.amount + '</td>' +
          '<td>' + t.fin + ' / ' + t.amount + '</td>' +
          '<td>' + esc(t.mat) + '</td>' +
          '<td>' + t.th.toFixed(1) + '</td>' +
          '<td><span class="mohe-tag">' + esc(t.tags) + '</span></td>' +
          '<td>' + (t.resolved ? '<span class="mohe-tag green">已解析</span>' : '<span class="mohe-tag gray">解析中</span>') + '</td>' +
          '<td>' + esc(t.ct) + '</td>' +
          '</tr>';
      }).join('');
    }
    var pages = Math.max(1, Math.ceil(list.length / state.size));
    if (state.page > pages) state.page = pages;
    el('mohePage').innerHTML = Array.from({length:pages},function(_,i){return '<button type="button" class="mohe-btn" aria-label="第 '+(i+1)+' 页" '+(state.page===i+1?'aria-current="page"':'')+' data-page="'+(i+1)+'">'+(i+1)+'</button>'}).join('');
    el('mohePage').onclick=function(e){var button=e.target.closest('[data-page]');if(button){state.page=+button.dataset.page;render()}};
    el('moheTotal').textContent = '共 ' + list.length + ' 条';
    el('moheUrl').textContent = '';
    el('moheUrl').hidden = true;
    el('mohePrev').disabled = state.page <= 1;
    el('moheNext').disabled = state.page >= pages;
  }

  function toast(msg, type) {
    return window.__dajieToast(msg, type);
  }

  var nestingTasks = [];
  var nestingUpdate = null;
  var linkName = '';

  var linkClose = document.createElement('button');
  linkClose.className = 'mohe-close';
  linkClose.type = 'button';
  linkClose.setAttribute('aria-label', '关闭');
  linkClose.textContent = '×';
  el('moheLinkMask').querySelector('h4').appendChild(linkClose);
  linkClose.onclick = function () { el('moheLinkCancel').click(); };
  function openLink(name) {
    linkName = name;
    if (!nestingTasks.length) { toast('当前项目暂无套料任务，请先新建套料任务'); return; }
    el('moheLinkName').textContent = name;
    el('moheLinkSelect').innerHTML = nestingTasks.map(function (t) {
      return '<option value="' + esc(t.name) + '">' + esc(t.name) + (t.moduleNames && t.moduleNames.length ? '（' + esc([].concat(t.moduleNames).join('、')) + '）' : '') + '</option>';
    }).join('');
    el('moheLinkMask').classList.add('open');
    el('moheLinkSelect').focus();
  }
  el('moheLinkCancel').onclick = function () { el('moheLinkMask').classList.remove('open'); };
  el('moheLinkMask').onclick = function (e) { if (e.target === el('moheLinkMask')) el('moheLinkMask').classList.remove('open'); };
  el('moheLinkOk').onclick = function () {
    toast('请在套料任务中上传排样报告，再通过套料校验查询对应结果');
  };

  window.__openMoheTasks = function (tasks, updater) {
    nestingTasks = tasks || [];
    nestingUpdate = updater || null;
    el('moheMask').classList.add('open');
    el('moheKeyword').focus();
    render();
  };

  ['mohePrev','moheNext','moheClose'].forEach(function(id){var button=el(id),previous=id==='mohePrev',close=id==='moheClose';button.setAttribute('aria-label',close?'关闭':previous?'上一页':'下一页');button.innerHTML='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5"><path d="'+(close?'M3 3l18 18M21 3L3 21':previous?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg>'});
  el('moheQuery').innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span>查询</span>';
  var pageSize=document.createElement('select');pageSize.id='mohePageSize';pageSize.setAttribute('aria-label','每页条数');pageSize.innerHTML=[10,20,50,100].map(function(size){return '<option value="'+size+'">'+size+' 条/页</option>'}).join('');pageSize.onchange=function(){state.size=+pageSize.value;state.page=1;render()};el('moheNext').after(pageSize);
  el('moheClose').onclick = function () { el('moheMask').classList.remove('open'); };
  el('moheMask').onclick = function (e) { if (e.target === el('moheMask')) el('moheMask').classList.remove('open'); };
  var reset=document.createElement('button');reset.id='moheReset';reset.type='button';reset.className='mohe-btn';reset.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 10a8 8 0 1 1 0 5M4 4v6h6"/></svg><span>重置</span>';el('moheQuery').after(reset);
  function syncReset(){reset.disabled=!el('moheKeyword').value.trim()&&!state.keyword}
  el('moheKeyword').addEventListener('input',syncReset);
  reset.onclick=function(){el('moheKeyword').value='';state.keyword='';state.page=1;render();syncReset()};syncReset();
  el('moheQuery').onclick = function () {
    state.keyword = el('moheKeyword').value.trim();syncReset();
    state.page = 1;
    render();
  };
  el('mohePrev').onclick = function () { if (state.page > 1) { state.page--; render(); } };
  el('moheNext').onclick = function () {
    var pages = Math.max(1, Math.ceil(filtered().length / state.size));
    if (state.page < pages) { state.page++; render(); }
  };
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('mohe-link')) {
      openLink(t.getAttribute('data-name'));
    }
  });
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.isComposing || document.querySelector('dialog[open]')) return;
    if (el('moheLinkMask').classList.contains('open')) el('moheLinkCancel').click();
    else if (el('moheMask').classList.contains('open')) el('moheClose').click();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
})();
