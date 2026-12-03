  UI.openCampaign = function (st) {
    const armies = S.armyList(st).filter((a) => a.kind === 'main' || a.status !== '行军');
    if (!armies.length) { UI.toast('没有可出击的军队。', 'warn'); return; }
    const defaults = armies.find((a) => S.armyAttackTargets(st, a).length) || armies[0];
    const armyButtons = armies.map((a) => {
      const city = S.getCity(st, a.locationId);
      const troops = (a.units || []).reduce((n, u) => n + u.size, 0);
      return `<button class="campaign-army-tab" data-army-id="${a.id}">
        <span class="campaign-army-seal">${a.kind === 'main' ? '主' : '别'}</span>
        <span><b>${esc(a.name)}</b><small>${esc(city?.name || '驻地')} · ${esc(a.general?.name || '无主帅')} · ${U.fmtInt(troops)} 人</small></span>
      </button>`;
    }).join('');
    UI.openModal({
      title: '各军出击',
      kicker: '军 府 · 一 战 定 局',
      seal: '征',
      size: 'lg',
      body: `<p class="modal-lead">各军分驻不同城池，各有主帅。只能攻击驻地粮道相邻的敌城；交战会立即结算，不再进入围城界面。</p>
        <div class="campaign-army-tabs">${armyButtons}</div>
        <div class="campaign-army-panel" data-army-panel></div>`,
      footer: '<div class="modal-actions"><button class="btn btn-text" data-modal-close="1">按兵不动</button></div>',
      onMount: (layer) => {
        const panel = layer.querySelector('[data-army-panel]');
        const render = (armyId) => {
          const army = armies.find((a) => a.id === armyId) || defaults;
          layer.querySelectorAll('[data-army-id]').forEach((b) => b.classList.toggle('is-active', b.dataset.armyId === army.id));
          const city = S.getCity(st, army.locationId);
          const targets = S.armyAttackTargets(st, army);
          const commander = army.general ? `${army.general.name} · 统 ${army.general.command}` : '未设主帅';
          const head = `<div class="campaign-army-head"><span>${esc(city?.name || '驻地')}</span><b>${esc(army.name)}</b><em>${esc(commander)}</em></div>`;
          if (!targets.length) {
            panel.innerHTML = `${head}<div class="side-empty compact"><h4>此军暂时无城可攻</h4><p>只能攻打驻地粮道相邻的敌城。先控制道路、保证城中有粮，或让此军移驻到前线。</p></div>`;
            return;
          }
          const rows = targets.map((t) => {
            const ratio = t.power / Math.max(1, t.defense);
            const word = ratio >= 1.6 ? '我强' : ratio >= 0.9 ? '相当' : '敌强';
            return `<button class="campaign-card" data-target="${t.city.id}">
              <span class="campaign-seal" style="--faction:${S.faction(st, t.city.faction)?.color || '#aaa'}">${S.faction(st, t.city.faction)?.seal || '敌'}</span>
              <span class="campaign-copy"><b>${esc(t.city.name)} <small>${esc(t.city.level)} · ${esc(S.faction(st, t.city.faction)?.name || '')}</small></b>
                <em>守军 ${U.fmtNum(t.city.garrison)} · 城防 ${Math.round(t.city.wall)} · 存粮 ${t.supplyDays} 日 · 士气 ${Math.round(t.city.morale)}</em></span>
              <span class="campaign-ratio ${ratio >= 1.3 ? 'good' : ratio < 0.8 ? 'bad' : ''}">${word} <b>${U.round(ratio, 1)}</b></span>
              <span class="campaign-arrow">›</span>
            </button>`;
          }).join('');
          panel.innerHTML = `${head}<div class="campaign-list">${rows}</div><p class="campaign-armies-note">交战立即结算；胜则入城，败则折兵退回。</p>`;
          panel.querySelectorAll('[data-target]').forEach((b) => {
            b.addEventListener('click', () => UI.openCampaignFor(st, b.dataset.target, army.id));
          });
        };
        layer.querySelectorAll('[data-army-id]').forEach((b) => {
          b.addEventListener('click', () => render(b.dataset.armyId));
        });
        render(defaults.id);
      },
    });
  };

  UI.openCampaignFor = async function (st, cityId, armyId) {
    const city = S.getCity(st, cityId);
    if (!city) return;
    const army = armyId
      ? S.armyById(st, armyId)
      : (S.armyList(st).find((a) => S.armyAttackTargets(st, a).some((t) => t.city.id === cityId)) || S.armyById(st, 'main'));
    const check = S.canArmyAttack(st, army, city);
    if (!check.ok) { UI.toast(check.reasons.join('；'), 'warn', 5200); return; }
    UI.closeModal();
    if (!S.isAtWar(st, st.player.faction, city.faction)) {
      const ok = await UI.confirm({
        title: '一战定局',
        text: `${army.name}（${army.general?.name || '无主帅'}）将进攻粮道相邻的${city.name}。战斗会立即结算，胜则入城，败则折兵退回。确定开战吗？`,
        confirmText: '开战',
        cancelText: '再等一等',
        danger: true,
        seal: '战',
      });
      if (!ok) return;
      A.declareWarOn(st, city.faction);
    }
    const result = S.resolveArmyAttack(st, army, city);
    if (!result.ok) { UI.toast(result.reason, 'warn'); return; }
    S.save(st);
    UI.refresh();
    UI.showAutoBattleResult(result);
  };

  UI.showAutoBattleResult = function (result) {
    if (!result) return;
    const lines = [
      `折损 ${U.fmtNum(result.loss)} 人 · 余部 ${U.fmtNum(result.survivors)} 人`,
      `我方战力 ${U.fmtNum(result.power)} · 守军战力 ${U.fmtNum(result.defense)} · 胜算 ${result.winChance}%`,
      `治下城池 ${S.territories(BW.state).length} 座`,
    ];
    if (result.cascade) {
      lines.push(`州郡属县归附 ${result.cascade.same.length} 座`);
      const joined = result.cascade.neighbors.filter((n) => n.toPlayer).length;
      if (joined) lines.push(`邻郡来降 ${joined} 座`);
    }
    UI.openModal({
      title: result.won ? '克城' : '败退',
      kicker: result.won ? '战 报 · 入 城' : '战 报 · 退 兵',
      seal: result.won ? '胜' : '败',
      size: 'md',
      body: `<p class="modal-lead">${esc(result.text)}</p>
        <div class="stat-grid compact-grid">${lines.map((l) => `<div><span>战果</span><b>${esc(l)}</b></div>`).join('')}</div>`,
      footer: '<div class="modal-actions"><button class="btn btn-primary" data-modal-close="1">回军府</button></div>',
    });
  };

