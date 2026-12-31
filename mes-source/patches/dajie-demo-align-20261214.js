
/* ============================================================================
 * demo 对齐补丁 · dajie-demo-align-20261214（行为层）
 * 1) 页面检测：body.dajie-page-model / dajie-page-nest / dajie-page-import
 * 2) 模型管理：树头徽标 + 一键展开/折叠（复用原按钮功能）、demo 节点图标、
 *    树底部状态条、视口装饰、工具栏计数
 * 3) 管材套料：表头徽标/提示、状态胶囊、计数加粗
 * 4) 导入 IFC：文件条图标/元信息、状态数字加粗、返回箭头
 * 5) 侧边栏：demo 组图标
 * 约束：只读 React 状态 + 复用原生交互；不改树数据/三维数据/业务逻辑。
 * ========================================================================== */
(function () {
  if (window.__dajieDemoAlign) return;
  window.__dajieDemoAlign = true;

  var D_FOLD = 'M4 7l4-4 4 4M4 13l4-4 4 4';
  var D_EXPAND = 'M4 5l4 4 4-4M4 11l4 4 4-4';
  /* 树与侧边栏图标均保留原生，不做任何替换（用户明确要求） */

  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* 内联 !important 写入（值相同则跳过，避免 MutationObserver 自触发） */
  function setInline(el, props) {
    Object.keys(props).forEach(function (k) {
      if (el.style.getPropertyValue(k) !== props[k]) {
        el.style.setProperty(k, props[k], 'important');
      }
    });
  }

  /* ---------------- 页面检测 ---------------- */
  function detectPage() {
    var b = document.body;
    var model = !!$('[data-container-id="project-detail-tree"]');
    var nest = !!$('[data-container-id="project-detail-nesting-table"]');
    var imp = !!$('.ifc-import-page');
    b.classList.toggle('dajie-page-model', model && !imp);
    b.classList.toggle('dajie-page-nest', nest && !imp);
    b.classList.toggle('dajie-page-import', imp);
  }

  /* ---------------- 模型管理 ---------------- */
  function secondLevelCount(treeSec) {
    var directory=treeSec.querySelector('.tree-directory[data-component-total]');
    if(directory)return Number(directory.dataset.componentTotal)||0;
    return $all('.directory-component-count',treeSec).reduce(function(sum,node){return sum+(Number(node.textContent)||0)},0);
  }

  function treeAnyOpen(treeSec) {
    return !!treeSec.querySelector('.ant-tree-switcher_open, .ant-tree-switcher-open');
  }

  function setToggleState(btn, open) {
    var label = open ? '一键折叠' : '一键展开';
    var txt = btn.querySelector('.dajie-tree-toggle-text');
    if (txt && txt.textContent !== label) txt.textContent = label;
    if (btn.title !== label) btn.title = label;
    btn.setAttribute('aria-label', open ? '一键折叠全部节点' : '一键展开全部节点');
    var ico = btn.querySelector('.dajie-tree-toggle-ico');
    var want = open ? D_FOLD : D_EXPAND;
    if (ico && ico.getAttribute('data-d') !== want) {
      ico.setAttribute('data-d', want);
      ico.innerHTML = '<path d="' + want + '"/>';
    }
  }

  function syncTreeToggle(sec) {
    var btn = document.querySelector('.dajie-tree-toggle-all');
    if (!btn) return;
    var open = treeAnyOpen(sec);
    setToggleState(btn, open);
  }

  function treeNativeButton(sec, keyword) {
    var hit = null;
    $all('.directory-toolbar > button', sec).forEach(function (b) {
      if ((b.textContent || '').trim() === keyword) hit = b;
    });
    return hit;
  }

  function modelPage() {
    var sec = $('[data-container-id="project-detail-tree"]');
    if (!sec) return;
    if (sec.classList.contains('dajie-tree-collapsed')) sec.classList.remove('dajie-tree-collapsed');

    /* W3: 树卡整体上移 52px 后补足高度（原生 height:100% 压过 CSS calc，用 inline !important 兜底） */
    var tdEl = sec.querySelector('.tree-directory');
    /* X13c: TD 高度统一由 CSS calc(100vh - 293px) 管理 */

    /* 树头：计数徽标 */
    var title = sec.querySelector('.directory-model-list-title');
    if (title && !title.querySelector('.dajie-count-badge')) {
      var badge = document.createElement('span');
      badge.className = 'dajie-count-badge';
      badge.textContent = '0';
      title.appendChild(badge);
    }
    var n = secondLevelCount(sec);
    if (title) {
      var bd = title.querySelector('.dajie-count-badge');
      if (bd && bd.textContent !== String(n)) bd.textContent = String(n);
    }

    /* 树头：一键展开/折叠按钮（放入树容器标题行右侧；title 行为补丁安全区，badge 先例） */
    var toolbar = sec.querySelector('.directory-toolbar');
    var btn = document.querySelector('.dajie-tree-toggle-all');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dajie-tree-toggle-all';
      btn.title = '一键折叠';
      btn.setAttribute('aria-label', '一键折叠全部节点');
      btn.innerHTML =
        '<svg class="dajie-tree-toggle-ico" width="13" height="13" viewBox="0 0 16 16" fill="none" ' +
        'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" data-d="' + D_FOLD + '">' +
        '<path d="' + D_FOLD + '"/></svg><span class="dajie-tree-toggle-text">一键折叠</span>';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (document.body.classList.contains('dajie-page-import')) {
          /* 导入页：折叠/展开 IFC 树（纯视觉，不触碰树数据） */
          var tp = document.querySelector('.ifc-tree-preview');
          if (!tp) return;
          tp.classList.toggle('dajie-tree-collapsed-ifc');
          setToggleState(btn, !tp.classList.contains('dajie-tree-collapsed-ifc'));
          return;
        }
        var s = $('[data-container-id="project-detail-tree"]');
        if (!s) return;
        /* Project trees use React's expansion state for both individual and all-node actions. */
        s.classList.remove('dajie-tree-collapsed');
        var nativeButton = treeNativeButton(s, treeAnyOpen(s) ? '全部折叠' : '全部展开');
        if (nativeButton) nativeButton.click();
        requestAnimationFrame(function () { syncTreeToggle(s); });
      });
      btn.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      document.body.appendChild(btn);
    }
    var titleRow = sec.querySelector('.directory-model-list-title');
    var isIfc = document.body.classList.contains('dajie-page-import');
    var hostRow = isIfc ? document.querySelector('.ifc-tree-preview .ifc-preview-head') : titleRow;
    if (hostRow) {
      /* 按钮入容器：导入页挂 IFC 树标题行、建模页挂标题行，均在行内右侧 */
      if (btn.parentElement !== hostRow) hostRow.appendChild(btn);
      setInline(btn, { 'position': 'static', 'margin-left': 'auto', 'flex': '0 0 auto', 'display': 'inline-flex', 'z-index': 'auto', 'left': 'auto', 'top': 'auto' });
      if (isIfc) {
        var tpState = document.querySelector('.ifc-tree-preview');
        if (tpState) setToggleState(btn, !tpState.classList.contains('dajie-tree-collapsed-ifc'));
      } else {
        syncTreeToggle(sec);
      }
    } else {
      if (btn.parentElement !== document.body) document.body.appendChild(btn);
      setInline(btn, { 'display': 'none' });
    }

    /* 树节点图标与展开箭头保持原生，不做替换（用户明确要求） */

    /* 树底部状态条 */
    var dir = sec.querySelector('.tree-directory');
    if (dir && !dir.querySelector('.dajie-tree-footer')) {
      var foot = document.createElement('div');
      foot.className = 'dajie-tree-footer';
      foot.innerHTML = '<span class="dajie-status-dot"></span> 节点列表已同步';
      dir.appendChild(foot);
    }

    /* 视口装饰 */
    var viewer = sec.querySelector('.structure-model');
    if (viewer) {
      /* 绑定标签胶囊：精确定位到 viewer 内部右上（demo 12/14） */
      var detail = sec.querySelector('.directory-detail');
      var summary = sec.querySelector('.directory-model-summary');
      if (detail && summary) {
        var dr = detail.getBoundingClientRect();
        var vr = viewer.getBoundingClientRect();
        if (vr.height > 0) {
          var sTop = Math.round(vr.top - dr.top + 12);
          var sRight = Math.round(dr.right - vr.right + 14);
          if (parseFloat(summary.style.top) !== sTop) summary.style.setProperty('top', sTop + 'px', 'important');
          if (parseFloat(summary.style.right) !== sRight) summary.style.setProperty('right', sRight + 'px', 'important');
        }
      }
      if (!viewer.querySelector('.dajie-viewer-title')) {
        var vt = document.createElement('span');
        vt.className = 'dajie-viewer-title';
        vt.textContent = '三维模型预览';
        viewer.appendChild(vt);
      }
      if (!viewer.querySelector('.dajie-viewer-tip')) {
        var tip = document.createElement('div');
        tip.className = 'dajie-viewer-tip';
        tip.textContent = '拖拽平移 · 滚轮缩放 · 点击构件列表切换查看';
        viewer.appendChild(tip);
      }

    }

    /* 工具栏：清理主按钮内联 !important + 计数 hint */
    var bar = $('.dj-v6-proj-bar');
    if (bar) {
      var primary = bar.querySelector(':scope > button.ant-btn-primary');
      if (primary && primary.style) {
        ['border-radius', 'padding', 'border-width', 'line-height'].forEach(function (k) {
          if (primary.style.getPropertyValue(k)) primary.style.removeProperty(k);
        });
        if (!primary.querySelector('svg.dajie-import-ico')) {
          var isvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          isvg.setAttribute('class', 'dajie-import-ico');
          isvg.setAttribute('width', '15');
          isvg.setAttribute('height', '15');
          isvg.setAttribute('viewBox', '0 0 16 16');
          isvg.setAttribute('fill', 'none');
          isvg.innerHTML = '<path d="M8 2.5v7M4.8 6.3L8 9.5l3.2-3.2M3 11.5v1a1 1 0 001 1h8a1 1 0 001-1v-1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
          primary.insertBefore(isvg, primary.firstChild);
        }
      }
      var hint = bar.querySelector('.dajie-result-hint');
      if (!hint) {
        hint = document.createElement('span');
        hint.className = 'dajie-result-hint';
        bar.appendChild(hint);
      }
      if (n > 0) hint.innerHTML = '共 <b>' + n + '</b> 个构件';
    }
  }

  /* ---------------- 管材套料 ---------------- */
  function nestPage() {
    var sec = $('[data-container-id="project-detail-nesting-table"]');
    if (!sec) return;
    sec.style.removeProperty('margin-top');
    var filter = document.querySelector('[data-container-id="project-detail-nesting-filter"]');
    if (filter) filter.style.removeProperty('margin-top');

    /* 表头与表体列宽由共享列表组件计算，不在此单独调整。 */
    /* M. demo 精确对齐：区块自身 padding 归零（React 内联 16px）、表格内层贴边、表头/行高 -4
       X7-U3: filter 区块 padding 不再清零 —— x13cTune 会维持 0 16px（与模型页工具栏 x=219 对齐），
       若在此清零会造成批量组测量窗口与稳态不一致（右缘差 16px 拉锯） */
    var filterSecM = $('[data-container-id="project-detail-nesting-filter"]');
    if (filterSecM) {
      var fInput = filterSecM.querySelector('input');
      if (fInput) fInput.style.setProperty('height', '34px', 'important');
    }
    setInline(sec, { 'padding-left': '16px', 'padding-right': '16px' });
    var tblEl = sec.querySelector('.ant-table');
    if (tblEl && tblEl.parentElement) setInline(tblEl.parentElement, { 'padding-left': '0', 'padding-right': '0' });
    if (filterSecM) {
      $all('.canvas-filter-content, .container-business-content, .canvas-filter-layout', filterSecM).forEach(function (el) {
        setInline(el, { 'padding-left': '0', 'padding-right': '0' });
      });
    }
    $all('.canvas-filter-content, .container-business-content, .ant-table-container, .ant-table', sec).forEach(function (el) {
      setInline(el, { 'padding-left': '0', 'padding-right': '0' });
    });
    $all('.ant-table-thead th', sec).forEach(function (th) {
      setInline(th, { 'padding-top': '10px', 'padding-bottom': '10px' });
    });
    $all('.ant-table-tbody tr.ant-table-row > td', sec).forEach(function (td) {
      setInline(td, { 'padding-top': '10px', 'padding-bottom': '10px' });
    });
    /* 查询/重置按钮：旧全局规则特异性极高，用内联 !important 固定 demo 白底样式 */
    var filterSec = $('[data-container-id="project-detail-nesting-filter"]');
    if (filterSec) {
      var queryBtn = filterSec.querySelector('button.dajie-existing-query, .canvas-filter-layout > button.ant-btn');
      if (queryBtn) {
        setInline(queryBtn, {
          'background': '#ffffff', 'background-color': '#ffffff',
          'border': '1px solid #e8e8e8', 'border-color': '#e8e8e8',
          'color': '#595959', 'border-radius': '6px',
          'height': '32px', 'min-height': '32px', 'max-height': '32px',
          'padding': '0 15px', 'min-width': '0', 'box-shadow': 'none',
          'display': 'inline-flex', 'align-items': 'center', 'justify-content': 'center',
          'gap': '6px', 'font-size': '13px', 'font-weight': '500', 'line-height': '1'
        });
      }
      var resetBtn = filterSec.querySelector('.dajie-filter-reset');
      if (resetBtn) {
        setInline(resetBtn, {
          'background': 'transparent', 'background-color': 'transparent',
          'border-color': 'transparent', 'color': '#595959', 'box-shadow': 'none'
        });
      }
    }
    /* 批量操作在原表格 header 中按正常文档流排版。 */
    /* X7-U2: 「套料任务列表」标题行整行删除（标题/计数徽标/右侧提示文案不再创建，
       批量操作组由上方逻辑外浮至工具栏行；header 已折叠为 0 高） */
    /* 计数加粗 + 批量按钮文案对齐 demo */
    var batch = sec.querySelector('.nesting-task-batch');
    if (batch) {
      /* 不改写 React 文本节点（原 innerHTML 加粗会导致重渲染 removeChild 冲突） */
      var span = batch.querySelector(':scope > span');
      if (span) span.style.setProperty('font-weight', '500', 'important');
      $all('button', batch).forEach(function (b) {
        var sp = b.querySelector('span');
        if (sp && sp.textContent.trim() === '批量下载资料') sp.textContent = '批量下载套料文件';
        /* X7-U4: 批量按钮与工具栏控件统一 32px/4px 圆角（dajie-orange 的 .preview-mode .ant-btn-sm
           24px 规则级联对抗不稳定，按本文件惯例用内联 !important 钉住） */
        b.style.setProperty('height', '32px', 'important');
        b.style.setProperty('min-height', '32px', 'important');
        b.style.setProperty('padding', '0 12px', 'important');
        b.style.setProperty('border-radius', '4px', 'important');
        b.style.setProperty('font-size', '13px', 'important');
        b.style.setProperty('font-weight', '400', 'important');
        b.style.setProperty('line-height', '1', 'important');
        b.style.setProperty('box-shadow', 'none', 'important');
      });
    }
    /* 状态胶囊 */
    $all('.ant-table-tbody > tr.ant-table-row', sec).forEach(function (tr) {
      /* 新版套料行已有 .nsp 状态组件；旧版按固定第 6 列加胶囊会误伤当前「材质」列。 */
      if (tr.querySelector('.nsp')) return;
      var td = tr.querySelector('td:nth-child(6)');
      if (!td || td.querySelector('.dajie-status-tag')) return;
      var text = (td.textContent || '').trim();
      if (!text) return;
      var tag = document.createElement('span');
      var pending = text.indexOf('未上传') !== -1;
      tag.className = 'dajie-status-tag ' + (pending ? 'is-pending' : 'is-done');
      tag.textContent = text;
      /* 原文本以 font-size:0 隐藏并保留（React 可正常更新），胶囊为新增元素 */
      setInline(td, { 'font-size': '0' });
      td.appendChild(tag);
    });
  }

  /* ---------------- 导入 IFC ---------------- */
  function localizeEmpty() {
    document.querySelectorAll('.nesting-workspace-right .ant-table-body').forEach(function(body){
      var empty=body.closest('.ant-table-empty'),hint=body.querySelector('.mes-nesting-empty');
      if(empty&&!hint){hint=document.createElement('div');hint.className='ant-empty mes-nesting-empty';hint.innerHTML='<div class="ant-empty-image"></div><div class="ant-empty-description">暂无零件，请选择左侧构件</div>';body.appendChild(hint);}
      if(!empty&&hint)hint.remove();
    });
    document.querySelectorAll(".nesting-workspace-right .ant-empty:not(:has(.ant-empty-description))").forEach(function(el){var text=document.createElement("div");text.className="ant-empty-description";text.textContent="暂无零件，请选择左侧构件";el.appendChild(text);});
    document.querySelectorAll('.ant-empty-description').forEach(function(el) {
      if (/^No data$/i.test(el.textContent.trim())) {
        el.textContent = el.closest('.nesting-workspace-right') ? '暂无零件，请选择左侧构件' : el.closest('.ant-table-wrapper')?.textContent.includes('管材类型') ? '暂无套料任务' : '暂无数据';
      }
    });
  }
  new MutationObserver(localizeEmpty).observe(document.body, {childList:true,subtree:true});
  localizeEmpty();
  function importPage() {
    var page = $('.ifc-import-page');
    if (!page) return;

    /* 文件条：图标 + 元信息（不动原文件名节点） */
    var summary = page.querySelector('.ifc-review-summary');
    if (summary) {
      if (!summary.querySelector('.dajie-file-ico')) {
        var ico = document.createElement('span');
        ico.className = 'dajie-file-ico';
        ico.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 2.2h5l3 3v8.6H4z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 2.2v3h3M6 9h4M6 11h3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        summary.insertBefore(ico, summary.firstChild);
      }

    }

    /* 中栏状态：不改写 React 文本节点，保持原文 */
    var sel = page.querySelector('.ifc-selected-element > span');
    if (sel) sel.style.setProperty('font-weight', '500', 'important');

    /* 返回项目：左箭头 */
    /* “+ 添加模型”：demo 为橙色文字按钮；主文件旧规则文字与背景同为橙色导致不可见 */
    var addBtn = page.querySelector('.ifc-module-drafts-head > button');
    if (addBtn) {
      setInline(addBtn, {
        'background': 'transparent', 'background-color': 'transparent',
        'border': 'none', 'box-shadow': 'none', 'color': '#ee6402',
        'font-size': '13px', 'height': '26px', 'padding': '0 4px'
      });
      var addSpan = addBtn.querySelector('span');
      if (addSpan) setInline(addSpan, { 'color': '#ee6402', 'font-size': '13px' });
    }
    /* 树搜索框：demo 左侧搜索图标 */
    var treeSearch = page.querySelector('.ifc-tree-preview input, .ifc-preview-head input');
    if (treeSearch && !treeSearch.parentElement.querySelector('.dajie-tree-search-ico')) {
      var tsIco = document.createElement('span');
      tsIco.className = 'dajie-tree-search-ico';
      tsIco.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.2" stroke="#bfbfbf" stroke-width="1.4"/><path d="M9.2 9.2L12.5 12.5" stroke="#bfbfbf" stroke-width="1.4" stroke-linecap="round"/></svg>';
      if (getComputedStyle(treeSearch.parentElement).position === 'static') {
        treeSearch.parentElement.style.position = 'relative';
      }
      treeSearch.parentElement.appendChild(tsIco);
      setInline(treeSearch, { 'padding-left': '28px' });
    }

    var back = page.querySelector('.ifc-import-page-header > button');
    if (back && !back.querySelector('svg.dajie-back-ico')) {
      var bsvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      bsvg.setAttribute('class', 'dajie-back-ico');
      bsvg.setAttribute('width', '15');
      bsvg.setAttribute('height', '15');
      bsvg.setAttribute('viewBox', '0 0 16 16');
      bsvg.setAttribute('fill', 'none');
      bsvg.innerHTML = '<path d="M13 8H3m0 0l4-4M3 8l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
      back.insertBefore(bsvg, back.firstChild);
    }
  }
  /* ---------------- 侧边栏 demo 化：默认展开态、几何、行距（按 demo 实测值） ---------------- */
  function navDemoFix() {
    var nav = document.querySelector('.layout-side-navigation');
    if (!nav) return;
    /* 初始全部展开：不再预设任何分组折叠；各级箭头点击仍可手动收起/展开（正常交互保留） */
    nav.dataset.dajieCollapseInit = '1';
    var navList = $('.layout-navigation-list', nav);
    if (navList) setInline(navList, { 'gap': '0' });
    /* 一级：图标 x25、文本 x45、行距 38 */
    $all('.navigation-page-row > button:first-of-type', nav).forEach(function (b) {
      setInline(b, { 'padding': '0 12px 0 9px', 'margin': '0 0 2px 0', 'gap': '4px', 'height': '36px', 'min-height': '36px' });
    });
    /* 子菜单：左缘与一级图标对齐（竖线 x30），子项文本 x45，行距 38 */
    $all('.sidebar-view-list', nav).forEach(function (l) {
      setInline(l, { 'margin-left': '14px', 'padding': '2px 0 4px' });
    });
    $all('.sidebar-view-list > button', nav).forEach(function (b) {
      setInline(b, { 'padding': '0 12px 0 15px', 'height': '36px', 'min-height': '36px', 'margin': '0 0 2px 0' });
    });
    var collapse = $('.navigation-collapse', nav);
    if (collapse) setInline(collapse, { 'justify-content': 'flex-start', 'padding': '0 0 0 22px' });
  }
/* ===== X13c. 三图反馈：保存数据隐藏 + 新建套料移至搜索框左侧（仅 model/nest 两页） ===== */
  
  /* X18：套料表列宽对齐 + 新建套料主橙化
   * antd 固定表头模式下 thead/tbody 是两张 table 各带 colgroup：
   * 表头用百分比、数据用像素，两套模板不一致导致数据列与表头逐列错位（错位量累进）。
   * 将 tbody 的 col 宽度逐列同步为 thead 的 col 宽度，两表共用一套列宽模板。 */  function x13cTune() {
  var isModel = document.body.classList.contains('dajie-page-model');
  var isNest = document.body.classList.contains('dajie-page-nest');
  if (!isModel && !isNest) return;
  if (isModel) {
    /* 保存数据按钮：删除（隐藏） */
    $all('.content-grid-canvas > .grid-container .canvas-button-group > button').forEach(function (btn) {
      if ((btn.textContent || '').trim() === '保存数据') setInline(btn, { 'display': 'none' });
    });
  }
  if (isNest) {
    /* 新建套料按钮：从 tabs 行按钮组移到查询检索行搜索框左侧（移动原节点，事件保留） */
    var btn = $all('.content-grid-canvas .canvas-button-group > button,.content-grid-canvas .canvas-button-group > .mes-disabled-trigger').filter(function (b) {
      return (b.textContent || '').trim() === '新建套料';
    })[0];
    var searchBox = document.querySelector('[data-container-id="project-detail-nesting-filter"] .canvas-filter-item.type-text');
    if (btn && searchBox && searchBox.previousElementSibling !== btn) {
      searchBox.parentElement.insertBefore(btn, searchBox);
      setInline(btn, { 'margin-right': '30px', 'flex': '0 0 auto' });
    }
    /* X13e v3（最终）: filter 卡 z9 浮于表卡(z7)之上，控件带不再被 HEADER 白底盖；
       卡背景/边框透明 + pointer-events:none 穿透，表卡标题条与批量按钮组（z7 内）
       透出且可点；pointer-events 为继承属性，卡 none 后仅控件自身恢复 auto */
    /* X23: filter 卡透明/z9/pointer-events 与表卡 margin 已全部转 CSS 固化（见 X23 段），
       此处仅保留 React 内联 margin-top 的内联覆盖（CSS 无法压过 React 内联 !important） */
    var nestFilterEl2 = document.querySelector('[data-container-id="project-detail-nesting-filter"]');
    var nestCard2 = nestFilterEl2 ? nestFilterEl2.closest('.grid-container') : null;
    /* React 原始内联 padding:0 !important 碾压 CSS，此处内联覆盖左右 16px（唯一必须内联的残留） */
    if (nestCard2) setInline(nestCard2, { 'padding': '0px 16px' });
    var nestTableEl = document.querySelector('[data-container-id="project-detail-nesting-table"]');
    if (nestTableEl) nestTableEl.style.removeProperty('margin-top');
  }
  /* X25: 套料页查询/重置按钮打标记类（查询是 ant-btn-primary 与新建套料同类，CSS 无法区分） */
  var nestFilterBtns = document.querySelector('[data-container-id="project-detail-nesting-filter"]');
  if (nestFilterBtns && document.body.classList.contains('dajie-page-nest')) {
    $all('[data-container-id="project-detail-nesting-filter"] button').forEach(function (b) {
      var t = (b.textContent || '').replace(/\s/g, '');
      if (t === '查询') {
        b.classList.add('dajie-nest-query');
        /* 内联引用变量：变量值由 CSS 类定义（常规 #EE6402 / hover #FF7A45），hover 时自动切换 */
        b.style.setProperty('background', 'var(--dj-nq-bg)', 'important');
        b.style.setProperty('border-color', 'var(--dj-nq-border)', 'important');
        b.style.setProperty('color', b.disabled?'#bfbfbf':'#fff', 'important');
        b.style.setProperty('border-radius', '4px', 'important');
        b.style.setProperty('font-size', '14px', 'important');
      } else if (t === '重置') {
        b.classList.add('dajie-nest-reset');
        b.style.setProperty('background', '#fff', 'important');
        b.style.setProperty('border-width', '1px', 'important');
        b.style.setProperty('border-style', 'solid', 'important');
        b.style.setProperty('border-color', 'var(--dj-nr-border)', 'important');
        b.style.setProperty('color', 'var(--dj-nr-color)', 'important');
        b.style.setProperty('border-radius', '4px', 'important');
        b.style.setProperty('font-size', '14px', 'important');
      }
    });
  }
  /* X26: 新建套料按钮规范（主橙+"+"icon，变量切换 hover 态；按钮带 React 内联 !important 只能内联覆盖） */
  $all('[data-container-id="project-detail-nesting-filter"] button').forEach(function (b) {
    if ((b.textContent || '').indexOf('新建套料') > -1) {
      b.classList.add('dajie-nest-new');
      b.style.setProperty('margin-right', b.closest('.mes-disabled-trigger')?'0px':'30px', 'important');
      b.style.setProperty('background', b.disabled?'#f5f5f5':'var(--dj-nn-bg)', 'important');
      b.style.setProperty('border-color', b.disabled?'#d9d9d9':'var(--dj-nn-border)', 'important');
      b.style.setProperty('color', b.disabled?'#bfbfbf':'#fff', 'important');
      b.style.setProperty('border-radius', '4px', 'important');
      b.style.setProperty('font-size', '14px', 'important');
    }
  });
  /* X13f: 返回列表按钮与 tabs 行垂直居中（模型/套料两页，动态适配视口，累计增量收敛） */
  var navEl = document.querySelector('.project-section-tabs .ant-tabs-nav');
  var backBtn = $all('button').filter(function (b) { return (b.textContent || '').trim() === '返回列表'; })[0];
  if (navEl && backBtn) {
    var nr = navEl.getBoundingClientRect(), br = backBtn.getBoundingClientRect();
    var delta = (nr.y + nr.height / 2) - (br.y + br.height / 2);
    if (Math.abs(delta) > 1) {
      var acc = parseFloat(backBtn.dataset.dajieCenterDelta || '0') + delta;
      backBtn.dataset.dajieCenterDelta = String(acc);
      setInline(backBtn, { 'transform': 'translateY(' + acc + 'px)' });
    }
  }
}


  /* X19 (v347): 套料页三卡规范留白 —— 容器轨道 [214-1894]，margin-left 3 / margin-right 13
     → 卡 [217-1881]，即侧边栏(193)+24、视口(1905)-24；grid item stretch 需同步宽 calc(100%-16px) */  function runAll() {
    detectPage();
    navDemoFix();
    if (document.body.classList.contains('dajie-page-model') || document.body.classList.contains('dajie-page-import')) modelPage();
    if (document.body.classList.contains('dajie-page-nest')) nestPage();
    if (document.body.classList.contains('dajie-page-import')) importPage();
    x13cTune();
    /* 树页之外不显示一键按钮（防止按钮残留在其他页面） */
    var strayToggle = document.querySelector('.dajie-tree-toggle-all');
    if (strayToggle && !document.body.classList.contains('dajie-page-model') && !document.body.classList.contains('dajie-page-import')) {
      setInline(strayToggle, { 'display': 'none' });
    }
  }

  var pending = false;
  var raf = window.requestAnimationFrame || function (f) { return window.setTimeout(f, 16); };
  function schedule() {
    if (pending) return;
    pending = true;
    raf(function () { pending = false; runAll(); });
  }

  function start() {
    runAll();
    var mo = new MutationObserver(function () {
      // Apply the page-specific layout before the first paint of the new canvas.
      detectPage();
      schedule();
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    /* X23: 1.2s 轮询已删除 —— React commit 由 MutationObserver 微任务级响应，消除"剥内联→补回"反复横跳 */
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();


(function(){
 let pending=false;window.__mesFullTableWidths=new WeakMap;const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
 function apply(){pending=false;document.querySelectorAll('.preview-mode .ant-table:not(.ant-table-empty),.ant-modal .ant-table:not(.ant-table-empty),.ant-drawer .ant-table:not(.ant-table-empty)').forEach(box=>{/* 报工弹窗（work-order-report-modal）的表格由 antd 固定布局管理：其时间输入框为 100% 宽，若在此按当前渲染宽度累加列宽会逐次放大并抖动，故跳过 */if(box.closest('.work-order-report-modal'))return;const widths=[];box.querySelectorAll('tr').forEach(row=>{if(row.closest('.ant-table')!==box||row.classList.contains('ant-table-measure-row'))return;Array.from(row.cells).forEach((cell,index)=>{if(cell.colSpan>1||cell.classList.contains('ant-table-cell-scrollbar'))return;const style=getComputedStyle(cell);let textWidth=0,walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT),textNode;while(textNode=walker.nextNode()){if(!textNode.textContent.trim())continue;const font=getComputedStyle(textNode.parentElement);context.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily;textWidth+=context.measureText(textNode.textContent).width}let width=Math.ceil(textWidth)+Math.ceil(parseFloat(style.paddingLeft)||0)+Math.ceil(parseFloat(style.paddingRight)||0)+16;cell.querySelectorAll('input,select,textarea').forEach(input=>width+=Math.ceil(input.getBoundingClientRect().width));if(cell.querySelector('.ant-checkbox'))width=Math.max(width,40);if(cell.textContent.trim()==='操作'||cell.classList.contains('dajie-operation-cell')||cell.hasAttribute('data-dj-list-op')){const buttons=[...cell.querySelectorAll('button,a')].filter(button=>getComputedStyle(button).display!=='none');width=32+Math.max(28,buttons.reduce((sum,button)=>{const font=getComputedStyle(button);context.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily;const icon=button.querySelector('.anticon'),iconWidth=icon&&getComputedStyle(icon).display!=='none'?icon.getBoundingClientRect().width+8:0;return sum+Math.ceil(context.measureText(button.textContent.trim()).width)+iconWidth},0)+Math.max(0,buttons.length-1)*8)}if(box.closest('.work-order-paged-table')&&(cell.textContent.trim()==='操作'||cell.hasAttribute('data-dj-list-op')||cell.querySelector('.canvas-table-child-actions'))){const visible=[...cell.querySelectorAll('button,a')].filter(button=>getComputedStyle(button).display!=='none');if(visible.length)width=32+visible.reduce((sum,button)=>sum+button.getBoundingClientRect().width,0)+Math.max(0,visible.length-1)*8;}widths[index]=Math.max(widths[index]||0,width)})});if(!widths.length)return;const compactNesting=!!box.closest('[data-container-id="project-detail-nesting-table"]');if(compactNesting){const headers=[...box.querySelectorAll('thead th')],rows=[...box.querySelectorAll('tbody tr')].filter(row=>row.closest('.ant-table')===box&&!row.classList.contains('ant-table-measure-row'));const measure=node=>{if(!node)return 0;const font=getComputedStyle(node);context.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily;return Math.ceil(context.measureText(node.textContent.trim()).width)};headers.forEach((head,index)=>{const name=head.textContent.trim(),cells=rows.map(row=>row.cells[index]).filter(Boolean);if(head.classList.contains('ant-table-selection-column')){widths[index]=40;return}if(name==='操作'){widths[index]=96;return}if(name==='状态'){widths[index]=Math.max(292,...cells.map(cell=>{const steps=[...cell.querySelectorAll('.nsp-step')];const flow=steps.reduce((sum,step)=>sum+measure(step),0)+Math.max(0,steps.length-1)*16;const note=cell.querySelector('.nsp-desc,.nsp-description,.nsp-note');return Math.max(flow,note?measure(note):0)+32}));return}if(name==='报工'){widths[index]=Math.max(72,measure(head)+32,...cells.map(cell=>measure(cell)+32));return}widths[index]=Math.max(60,measure(head)+32,...cells.map(cell=>{const tags=[...cell.querySelectorAll('.nesting-related-product')];return tags.length?Math.max(...tags.map(tag=>measure(tag)+16))+32:measure(cell)+32}));})}const compactRoute=box.closest('[data-container-id="production-routes-table"]')&&[...box.querySelectorAll("thead th")].map(cell=>cell.textContent.trim()).join("|")==="工序|前置工序|备注|操作";if(compactRoute)widths.splice(0,widths.length,280,360,160,96);let total=widths.reduce((a,b)=>a+b,0),port=box.querySelector('.ant-table-body,.ant-table-content')||box,available=port.clientWidth;box.querySelectorAll('table').forEach(table=>{if(table.closest('.ant-table')!==box)return;window.__mesFullTableWidths.set(table,widths);const size=Math.max(total,available);const opIndex=[...box.querySelectorAll('thead th')].findIndex(cell=>cell.textContent.trim()==='操作'),fillIndex=widths.findIndex((width,index)=>index!==opIndex&&width>40);const fitted=widths.slice();if(compactRoute){fitted[2]+=size-total;}else if(fillIndex>=0&&size>total){const flexible=widths.map((width,index)=>({width,index})).filter(item=>item.index!==opIndex&&item.width>40&&(!compactNesting||["任务名称","产品名称","材质"].includes([...box.querySelectorAll("thead th")][item.index]?.textContent.trim()))),base=flexible.reduce((sum,item)=>sum+item.width,0);let assigned=0;flexible.forEach((item,index)=>{const extra=index===flexible.length-1?size-total-assigned:Math.floor((size-total)*item.width/base);fitted[item.index]+=extra;assigned+=extra})}window.__mesFullTableWidths.set(table,fitted);if(compactNesting||box.closest('.work-order-paged-table')){table.querySelectorAll(':scope > thead > tr,:scope > tbody > tr').forEach(row=>{[...row.cells].forEach((cell,index)=>{if(!compactNesting&&cell.textContent.trim()!=='操作'&&!cell.querySelector('.canvas-table-child-actions'))return;if(cell.colSpan>1||!fitted[index]||cell.classList.contains('ant-table-cell-scrollbar'))return;const width=fitted[index]+'px';for(const property of ['width','min-width','max-width'])cell.style.setProperty(property,width,'important');cell.style.setProperty('--dj-list-col-width',width);if(!cell.classList.contains('ant-table-selection-column')){cell.style.setProperty('text-align','left','important');cell.style.setProperty('padding-left','16px','important');cell.style.setProperty('padding-right','16px','important')}const status=cell.querySelector('.nsp');if(status){status.style.setProperty('min-width','0','important');status.style.setProperty('max-width','100%','important');status.style.setProperty('width','100%','important')}})})}table.style.setProperty('table-layout','fixed','important');table.style.setProperty('width',size+'px','important');table.style.setProperty('min-width',total+'px','important');table.querySelectorAll(':scope > colgroup > col').forEach((col,index)=>{if(fitted[index]){col.style.setProperty('width',fitted[index]+'px','important');col.style.setProperty('--dj-list-col-width',fitted[index]+'px')}})})})}
 // React may rewrite only cell/col styles without replacing nodes (selection, sorting,
 // hover and restored page settings). Repair only this list when its shared vector drifts.
 new MutationObserver(records=>{
  const drift=records.some(({target})=>{
   if(!target.matches?.('th,td,col,table')||!target.closest('[data-container-id="project-detail-nesting-table"]'))return false;
   const table=target.matches('table')?target:target.closest('table');
   const fitted=window.__mesFullTableWidths.get(table);if(!fitted)return false;
   if(target.matches('table'))return target.style.width!==fitted.reduce((a,b)=>a+b,0)+'px';
   if(target.colSpan>1||target.classList.contains('ant-table-cell-scrollbar'))return false;
   const index=target.matches('col')?[...target.parentElement.children].indexOf(target):target.cellIndex;
   if(!fitted[index])return false;
   return target.style.width!==fitted[index]+'px'||(!target.matches('col')&&!target.classList.contains('ant-table-selection-column')&&(target.style.textAlign!=='left'||target.style.paddingLeft!=='16px'));
  });
  if(drift)schedule();
 }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['style','class']});
 window.__mesFitTableColumns=apply;
 function schedule(){if(pending)return;pending=true;requestAnimationFrame(apply)}
 new MutationObserver(function(){if(document.querySelector('.preview-mode :is([data-container-id="orders-work-table"],[data-container-id="production-operations-table"],[data-container-id="production-routes-table"])'))apply();else schedule()}).observe(document.body,{childList:true,subtree:true,characterData:true});window.addEventListener('resize',schedule);schedule();
})();
