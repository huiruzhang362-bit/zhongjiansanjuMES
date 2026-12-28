
(function () {
  function el(id) { return document.getElementById(id); }
  var currentTask = null;
  var currentFile = null;
  var doneCallback = null;
  var overwriteConfirmed = false;

  function toast(msg) {
    var box = el('nrToast');
    el('nrToastText').textContent = msg;
    box.classList.add('show');
    clearTimeout(box._timer);
    box._timer = setTimeout(function () { box.classList.remove('show'); }, 2600);
  }
  function fmtSize(bytes) {
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + ' MB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return bytes + ' B';
  }
  function setFile(file) {
    if (!file) return;
    if (!/\.(xlsx|xls)$/i.test(file.name)) { toast('文件格式不支持，请选择 .xlsx 或 .xls 文件'); return; }
    if (file.size > 20 * 1048576) { toast('文件超过 20 MB，请压缩后再上传'); return; }
    currentFile = file;
    el('nrFileName').textContent = file.name;
    el('nrFileSize').textContent = fmtSize(file.size);
    el('nrFile').classList.add('show');
    el('nrSubmit').disabled = false;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function showError(title, groups) {
    var box = el('nrError');
    box.innerHTML = '<strong>' + esc(title) + '</strong>' + groups.map(function (g) {
      var items = g.items.slice(0, 6).map(esc).join('、');
      return '<div class="nr-error-group">' + esc(g.label) + '（' + g.items.length + ' 项）</div><div class="nr-error-items">' + items + (g.items.length > 6 ? ' 等' : '') + '</div>';
    }).join('');
    box.classList.add('show');
  }
  function reset() {
    el('nrError').classList.remove('show');
    el('nrError').innerHTML = '';
    currentFile = null;
    overwriteConfirmed = false;
    el('nrInput').value = '';
    el('nrFile').classList.remove('show');
    el('nrSubmit').disabled = true;
  }
  function close() { window.__dajieCloseNestingDialog(el('nrMask')); reset(); }

  function requestClose() {
    if (!currentFile) { close(); return; }
    window.__dajieConfirm({
      title: '离开当前界面',
      content: '已选择排样报告，确定取消导入并离开当前界面吗？',
      cancelText: '继续编辑',
      okText: '确定离开',
      okMessage: '',
      onOk: close
    });
  }

  window.__openNestingReport = function (task, onDone) {
    currentTask = task || null;
    doneCallback = typeof onDone === "function" ? onDone : null;
    el('nrTaskName').textContent = currentTask ? currentTask.displayName || currentTask.name || '—' : '—';
    var product = currentTask && (currentTask.moduleNames || currentTask.products || currentTask.product || currentTask['产品名称']);
    if (Array.isArray(product)) product = product.join('、');
    el('nrTaskProduct').textContent = product || '—';
    reset();
    window.__dajieOpenNestingDialog(el('nrMask'), requestClose);
  };

  el('nrDrop').onclick = function () { el('nrInput').click(); };
  el('nrInput').onchange = function (e) { setFile(e.target.files[0]); };
  ['dragenter', 'dragover'].forEach(function (ev) {
    el('nrDrop').addEventListener(ev, function (e) { e.preventDefault(); el('nrDrop').classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    el('nrDrop').addEventListener(ev, function (e) { e.preventDefault(); el('nrDrop').classList.remove('over'); });
  });
  el('nrDrop').addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files.length) setFile(e.dataTransfer.files[0]);
  });
  el('nrFileRemove').onclick = reset;
  el('nrClose').onclick = requestClose;
  el('nrCancel').onclick = requestClose;
  el('nrMask').onclick = function (e) { if (e.target === el('nrMask')) requestClose(); };
  el('nrSubmit').onclick = async function () {
    if (!currentFile || el('nrSubmit').disabled) return;
    if (currentTask && currentTask.report && !overwriteConfirmed) {
      window.__dajieConfirm({title:'覆盖排样报告',content:'已有排样报告，覆盖后将重新核对零件并执行套料校验。',okText:'确认覆盖',cancelText:'取消',okMessage:'',onOk:function(){overwriteConfirmed=true;el('nrSubmit').click();}});
      return;
    }
    var name = currentTask && currentTask.name ? currentTask.name : '';
    el('nrSubmit').disabled = true;
    el('nrError').classList.remove('show');
    try {
      var buf = await currentFile.arrayBuffer();
      var wb = XLSX.read(buf, { type: 'array' });
      var partSheetName = wb.SheetNames.indexOf("零件信息") !== -1 ? "零件信息" : wb.SheetNames[0];
      var ws = wb.Sheets[partSheetName];
      var rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      var lines = currentTask.sourceLines || [];
      if (!lines.length) throw new Error('任务未保存完整来源绑定');
      var allocations = window.__MES_NESTING_CORE__.parseReport(rows, lines);
      var reportSheets = {};
      wb.SheetNames.forEach(function (sn) { reportSheets[sn] = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' }); });
      var report = {taskId:name,fileName:currentFile.name,partIds:lines.map(function(p){return p.id;}),allocations:allocations,sheets:reportSheets};
      if (!doneCallback) throw new Error('报告保存服务不可用');
      var saved = await doneCallback(name, report);
      window.__nestingReports = window.__nestingReports || {};
      window.__nestingReports[name] = report;
      toast('零件编号、规格、长度和数量核对通过，已导入 ' + (name ? name + ' 的' : '') + '排样报告「' + currentFile.name + '」');
      close();
      if (saved && saved.complete) await window.__openNestingCheck(saved, function(key,proof){return saved.complete(proof);});
    } catch (err) {
      showError('上传失败：' + (err && err.message ? err.message : '排样报告解析失败'), []);
      toast('上传失败：' + (err && err.message ? err.message : '排样报告解析失败') + '，任务状态保持不变');
      el('nrSubmit').disabled = false;
    }
  };
})();
