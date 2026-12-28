
(function () {
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var currentTask = null;
  var doneCallback = null;
  var allMatched = false;
  window.__nestingReports = window.__nestingReports || {};
  window.__moheNestingLinks = window.__moheNestingLinks || {};
  function toast(msg) {
    var box = el('ncToast');
    el('ncToastText').textContent = msg;
    box.classList.add('show');
    clearTimeout(box._timer);
    box._timer = setTimeout(function () { box.classList.remove('show'); }, 2800);
  }
  function close() { window.__dajieCloseNestingDialog(el('ncMask')); }
  window.__openNestingCheck = async function (task, onDone) {
    currentTask = task || {};
    doneCallback = typeof onDone === 'function' ? onDone : null;
    allMatched = false;
    el('ncSubmit').disabled = true;
    var report = currentTask.report;
    var parts = currentTask.sourceLines || [];
    var proof = null;
    var activeTask = currentTask;
    el('ncSubmit').textContent = '完成';
    el('ncTaskName').textContent = currentTask.displayName || currentTask.name || '—';
    el('ncTaskProduct').textContent = [].concat(currentTask.moduleNames || []).join('、') || '—';
    el('ncSummary').textContent = '正在查询并核对套料结果…';
    el('ncBody').innerHTML = '';
    el('ncCount').textContent = '';
    el('ncNote').className = 'nc-note';
    el('ncNote').textContent = '查询完成前不可验收。';
    window.__dajieOpenNestingDialog(el('ncMask'), close);
    try {
      if (!report || report.taskId !== currentTask.name) throw new Error('缺少当前任务的已保存报告');
      window.__MES_NESTING_CORE__.validateReport(parts, report.allocations);
      if (typeof currentTask.queryNesting !== 'function') throw new Error('未配置套料查询服务');
      var result = await currentTask.queryNesting(report);
      if (currentTask !== activeTask || !el('ncMask').classList.contains('open')) return;
      window.__MES_NESTING_CORE__.validateReport(parts, result.allocations);
      proof = {taskId:currentTask.name,reportFingerprint:JSON.stringify(report.allocations),allocations:result.allocations,mode:result.mode,verifiedAt:new Date().toISOString()};
      currentTask.proof = proof;
      if (!doneCallback) throw new Error('状态保存服务不可用');
      await doneCallback(currentTask.name, proof);
      allMatched = true;
      el('ncSummary').textContent = '排样报告：' + report.fileName + (result.mode === 'demo' ? ' · 演示设备结果' : ' · 激光魔盒查询结果');
      el('ncBody').innerHTML = parts.map(function(p){return '<tr><td><input type="checkbox" disabled checked /></td><td>'+esc(p.id)+'</td><td><div class="nc-name" title="'+esc(p.name)+'">'+esc(p.name)+'</div></td><td><span class="nc-tag">已包含</span></td><td><span class="nc-tag">已核对 '+p.quantity+' 件</span></td><td><span class="nc-tag">已关联</span></td></tr>';}).join('');
      el('ncCount').textContent = '共 '+parts.length+' 项 · 数量合计 '+parts.reduce(function(n,p){return n+p.quantity;},0)+' 件';
      el('ncNote').className = 'nc-note ok';
      el('ncNote').textContent = '编号、规格、长度和数量全部匹配，已更新为已套料，可创建工单。';
      el('ncSubmit').disabled = false;
    } catch(error) {
      el('ncSummary').textContent = report ? '排样报告：'+report.fileName : '尚未上传排样报告';
      el('ncNote').textContent = '校验失败：'+error.message+'。任务状态保持不变。';
      toast(el('ncNote').textContent);
    }
  };
  el('ncClose').onclick = close;
  el('ncCancel').onclick = close;
  el('ncMask').onclick = function (e) { if (e.target === el('ncMask')) close(); };
  el('ncSubmit').onclick = function () {
    if (!allMatched || el('ncSubmit').disabled) return;
    close();
  };
})();
